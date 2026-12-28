// L'ajout d'une ligne, avec l'appel exact écrit dans la règle commune, ajouter-une-ligne.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fauxGoogle } from './aide/google.mjs';

const REGLE = fs.readFileSync(new URL('../skills/kickoff-atelier/references/ajouter-une-ligne.md', import.meta.url), 'utf8');
const EXEMPLE = JSON.parse(REGLE.match(/```json\n([\s\S]+?)\n```/)[1]);

/** L'appel de la règle, avec d'autres valeurs. */
const appel = (sheetId, valeurs) => {
  const a = structuredClone(EXEMPLE);
  a.requests[0].insertDimension.range.sheetId = a.requests[1].updateCells.start.sheetId = sheetId;
  a.requests[1].updateCells.rows[0].values = valeurs.map(v => v ? { userEnteredValue: { stringValue: v } } : {});
  return a;
};
const melanger = t => { for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
const numeros = (g, f) => Object.fromEntries(Array.from(g.lire_(f), l => [l['clé'], l['numéro']]));

test('l’exemple de la règle crée P001, et chaque valeur arrive dans la bonne colonne', () => {
  const { g, feuilles, batchUpdate } = fauxGoogle();
  const config = g.installer(), a = structuredClone(EXEMPLE);
  a.requests[0].insertDimension.range.sheetId = a.requests[1].updateCells.start.sheetId = config.feuille_nouveaux_projets;
  batchUpdate(a);
  const [p, ...autres] = g.lire_(feuilles['Projets']);
  assert.equal(autres.length, 0);
  assert.deepEqual(['numéro', 'clé', 'table', 'binôme', 'appui R&D', 'sujet', 'titre', 'statut'].map(c => p[c]),
    ['P001', 'T3-K7QF', '3', 'Camille et Noa', '', 'S012', 'Comptes rendus', 'fiche']);
});

test('le tableau de la règle donne les colonnes dans l’ordre des onglets', () => {
  const { g } = fauxGoogle();
  const lignes = [...REGLE.matchAll(/^\| Une? [^|]+ \| `([^`]+)` \| `([^`]+)` \| (.+) \|$/gm)].map(m => [m[1], m[2], m[3].split(' · ')]);
  assert.deepEqual(lignes, [
    [g.INSCRIPTIONS['Projets'].onglet, 'feuille_nouveaux_projets', [...g.INSCRIPTIONS['Projets'].colonnes]],
    [g.INSCRIPTIONS['Sujets'].onglet, 'feuille_nouveaux_sujets', [...g.INSCRIPTIONS['Sujets'].colonnes]],
    ['Remontées', 'feuille_remontees', [...g.COLONNES['Remontées']]],
  ]);
});

test('24 binômes mélangés : rien de perdu, aucun numéro en double, et un numéro donné ne change jamais', () => {
  for (let essai = 0; essai < 8; essai++) {
    const { g, feuilles, batchUpdate } = fauxGoogle();
    const c = g.installer(), attendus = { projets: {}, corrections: {} };
    const actions = melanger(Array.from({ length: 24 }, (_, i) => [
      () => {
        batchUpdate(appel(c.feuille_nouveaux_projets, ['P-' + i, String(i % 6 + 1), 'Binôme ' + i, '', '', 'Projet ' + i, 'fiche']));
        attendus.projets['P-' + i] = numeros(g, feuilles['Projets'])['P-' + i];
        // Le binôme retrouve sa ligne par sa clé, puis la complète pendant que les autres continuent.
        const l = feuilles['Projets'].c.findIndex((_, n) => n && feuilles['Projets'].valeur(n, 1) === 'P-' + i);
        feuilles['Projets'].c[l][7] = 'construction'; feuilles['Projets'].c[l][9] = 'Résultat ' + i;
      },
      () => batchUpdate(appel(c.feuille_nouveaux_sujets, ['S-' + i, 'Sujet ' + i, 'irritant', '', '', '', 'oui', '', '', '1', 'table'])),
      () => batchUpdate(appel(c.feuille_remontees, ['R-' + i, '', '1', 'matin', 'astuce', 'Idée ' + i, 'non', ''])),
    ]).flat());
    actions.forEach(a => a());
    const projets = Array.from(g.lire_(feuilles['Projets']));
    assert.equal(projets.length, 24);
    assert.deepEqual(projets.map(p => p['numéro']), Array.from({ length: 24 }, (_, i) => 'P' + String(i + 1).padStart(3, '0')));
    assert.deepEqual(numeros(g, feuilles['Projets']), attendus.projets);
    for (const p of projets) assert.deepEqual([p.titre, p.statut, p['phrase de résultat']], ['Projet ', 'construction', 'Résultat '].map((t, n) => n === 1 ? t : t + p['clé'].slice(2)));
    assert.equal(new Set(Object.values(numeros(g, feuilles['Sujets']))).size, 24);
    assert.equal(new Set(Array.from(g.lire_(feuilles['Remontées']), r => r['clé'])).size, 24);
  }
});

test('en deux appels séparés, un binôme en efface un autre : c’est pourquoi la règle l’interdit', () => {
  const { g, feuilles, batchUpdate } = fauxGoogle();
  const c = g.installer(), [a, b] = ['A', 'B'].map(k => appel(c.feuille_nouveaux_projets, [k]).requests);
  batchUpdate({ requests: [a[0]] }); batchUpdate({ requests: [b[0]] });
  batchUpdate({ requests: [a[1]] }); batchUpdate({ requests: [b[1]] });
  assert.deepEqual(Object.keys(numeros(g, feuilles['Projets'])), ['B']);
});

test('les sujets du formulaire gardent leur numéro quand une table en ajoute', () => {
  const reponses = [['Submission ID', 'Titre'], ['t1', 'Un'], ['t2', 'Deux']];
  const { g, feuilles, tally, batchUpdate } = fauxGoogle({ reponses });
  const c = g.installer(); g.importerSujets();
  tally.c.push(['t3', 'Trois']); g.importerSujets();
  batchUpdate(appel(c.feuille_nouveaux_sujets, ['T2-S-AAAA', 'Né sur le board']));
  assert.deepEqual(numeros(g, feuilles['Sujets']), { t1: 'S001', t2: 'S002', t3: 'S003', 'T2-S-AAAA': 'S004' });
});

test('plus d’ajouts que de numéros prêts : les lignes d’avant restent justes', () => {
  const { g, feuilles, batchUpdate } = fauxGoogle();
  g.INSCRIPTIONS['Projets'].lignes = 3;
  const c = g.installer();
  for (const k of ['A', 'B', 'C', 'D']) batchUpdate(appel(c.feuille_nouveaux_projets, [k]));
  assert.deepEqual(numeros(g, feuilles['Projets']), { A: 'P001', B: 'P002', C: 'P003' });
  g.INSCRIPTIONS['Projets'].lignes = 5; g.installer();       // « Installer ou réparer » ajoute des numéros
  assert.deepEqual(numeros(g, feuilles['Projets']), { A: 'P001', B: 'P002', C: 'P003', D: 'P004' });
});
