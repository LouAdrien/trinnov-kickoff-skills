// Lance vraiment plusieurs exécutions du script en même temps, chacune dans son processus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const EXECUTION = fileURLToPath(new URL('./aide/execution.mjs', import.meta.url));
const { COLONNES } = vm.runInNewContext(fs.readFileSync(new URL('../skills/kickoff-preparer/assets/kickoff.gs', import.meta.url), 'utf8') + ';({ COLONNES })');
const ONGLETS = ['Projets', 'Sujets', 'Remontées'];

function preparer() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'kickoff-'));
  for (const d of ['memoire', 'drive/Projets', 'drive/Demandes', 'onglets/Tally', ...Object.keys(COLONNES).map(n => 'onglets/' + n)]) fs.mkdirSync(path.join(base, d), { recursive: true });
  for (const [nom, colonnes] of Object.entries(COLONNES)) fs.writeFileSync(path.join(base, 'onglets', nom, '1'), JSON.stringify(colonnes));
  [['Submission ID', 'Titre'], ...Array.from({ length: 20 }, (_, i) => ['tally' + i, 'Sujet ' + i])]
    .forEach((l, i) => fs.writeFileSync(path.join(base, 'onglets/Tally', String(i + 1)), JSON.stringify(l)));
  return base;
}
const deposer = (base, onglet, cle) => {
  const f = path.join(base, 'drive/Demandes', cle + '.json');
  fs.writeFileSync(f + '.tmp', JSON.stringify({ onglet, lignes: [{ 'clé': cle, titre: 'Projet ' + cle }] })); fs.renameSync(f + '.tmp', f);
};
const executer = (base, verrou, fonction) => new Promise((ok, non) => {
  const p = spawn(process.execPath, [EXECUTION, base, verrou, fonction]); let erreur = '';
  p.stderr.on('data', x => { erreur += x; });
  p.on('close', code => code ? non(new Error(erreur)) : ok());
});
const lire = (base, onglet) => fs.readdirSync(path.join(base, 'onglets', onglet)).map(Number).filter(n => n > 1).sort((a, b) => a - b)
  .map(n => ({ n, v: JSON.parse(fs.readFileSync(path.join(base, 'onglets', onglet, String(n)), 'utf8')) }));

/** 24 binômes, 24 sujets ajoutés et 24 remontées, avec huit exécutions à la fois et l'import Tally en plus. */
async function toutEnMemeTemps(verrou) {
  const base = preparer(), attendues = { Projets: [], Sujets: [], 'Remontées': [] };
  const demande = i => ONGLETS.forEach(o => { const c = o[0] + i; attendues[o].push(c); deposer(base, o, c); });
  for (let i = 0; i < 12; i++) demande(i);
  const premieres = ['traiterDemandes', 'traiterDemandes', 'traiterDemandes', 'importerSujets', 'importerSujets'].map(f => executer(base, verrou, f));
  for (let i = 12; i < 24; i++) demande(i);                  // d'autres arrivent pendant l'écriture
  await Promise.all([...premieres, ...Array.from({ length: 3 }, () => executer(base, verrou, 'traiterDemandes'))]);
  await executer(base, verrou, 'traiterDemandes');           // le passage de la minute suivante
  for (let i = 0; i < 20; i++) attendues.Sujets.push('tally' + i);
  const ecarts = [];
  for (const o of ONGLETS) {
    const lignes = lire(base, o), cles = lignes.map(l => l.v[1 - (o === 'Remontées')]);
    if (JSON.stringify([...cles].sort()) !== JSON.stringify([...attendues[o]].sort())) ecarts.push(`${o} : ${new Set(cles).size} clés sur ${attendues[o].length}, ${cles.length} lignes`);
    if (lignes.some((l, i) => l.n !== i + 2)) ecarts.push(o + ' : trou dans les numéros');
    if (o === 'Projets') for (const { n, v } of lignes) {
      const nom = `P${String(n - 1).padStart(3, '0')} - Projet ${v[1]}`;
      if (v[COLONNES.Projets.indexOf('dossier')] !== 'https://drive/' + nom || !fs.existsSync(path.join(base, 'drive/Projets', nom))) ecarts.push(nom + ' : mauvais dossier');
    }
  }
  fs.rmSync(base, { recursive: true, force: true });
  return ecarts;
}

test('huit exécutions en même temps : aucune ligne perdue, doublée ou mal numérotée', async () => {
  for (let essai = 0; essai < 5; essai++) assert.deepEqual(await toutEnMemeTemps('avec'), []);
});

test('le même essai sans verrou perd des lignes : le test ci-dessus sait voir le problème', async t => {
  let ecarts = [];
  for (let essai = 0; essai < 5 && !ecarts.length; essai++) ecarts = await toutEnMemeTemps('sans').catch(e => [e.message]);
  t.diagnostic(ecarts.slice(0, 3).join(' | '));
  assert.ok(ecarts.length);
});
