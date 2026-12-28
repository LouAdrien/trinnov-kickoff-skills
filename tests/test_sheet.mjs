// Exécute assets/kickoff.gs sur un faux Google Sheet et un faux Drive, en mémoire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code = fs.readFileSync(new URL('../skills/kickoff-preparer/assets/kickoff.gs', import.meta.url), 'utf8');

function fauxGoogle({ reponses = [], maintenant } = {}) {
  class Feuille {
    constructor(nom) { this.nom = nom; this.c = []; this.formats = {}; this.protections = []; this.regles = {}; }
    getMaxRows() { return 1000; }
    getLastRow() { let n = 0; this.c.forEach((l, i) => { if (l && l.some(v => v !== '' && v != null)) n = i + 1; }); return n; }
    setFrozenRows() {}
    getProtections() { return this.protections; }
    getDataRange() { const larg = Math.max(...this.c.map(l => (l || []).length), 1); return this.getRange(1, 1, Math.max(this.getLastRow(), 1), larg); }
    affiche(l, k) {
      const v = (this.c[l] || [])[k];
      const n = v === '=ROW()-1' ? l : v;
      const f = this.formats[k];
      if (typeof n === 'number' && f && f !== '@') return f.replace(/"/g, '').replace(/0+$/, z => String(n).padStart(z.length, '0'));
      return n == null ? '' : String(n);
    }
    getRange(l, k, nl = 1, nk = 1) {
      const F = this;
      const r = {
        getDisplayValues: () => Array.from({ length: nl }, (_, i) => Array.from({ length: nk }, (_, j) => F.affiche(l - 1 + i, k - 1 + j))),
        setValues(v) { assert.equal(v.length, nl); assert.equal(v[0].length, nk); v.forEach((x, i) => x.forEach((y, j) => { (F.c[l - 1 + i] ||= [])[k - 1 + j] = y; })); return r; },
        setFormula(f) { for (let i = 0; i < nl; i++) (F.c[l - 1 + i] ||= [])[k - 1] = f; return r; },
        setNumberFormat(f) { for (let j = 0; j < nk; j++) F.formats[k - 1 + j] = f; return r; },
        setDataValidation(x) { F.regles[k - 1] = x; return r; },
        protect() { const p = { setDescription: () => p, setWarningOnly: b => { p.alerte = b; return p; } }; F.protections.push(p); return p; },
      };
      for (const m of ['setFontWeight', 'setBackground', 'setFontColor', 'setVerticalAlignment', 'setWrap']) r[m] = () => r;
      return r;
    }
  }
  let id = 0;
  const iter = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  class Fichier { constructor(n, c, t) { Object.assign(this, { n, c, t, id: 'f' + ++id }); } getId() { return this.id; } getName() { return this.n; } getMimeType() { return this.t; } getSize() { return this.c.length; } getLastUpdated() { return this.maj || 0; } getDateCreated() { return Number(this.id.slice(1)); } getBlob() { return { getDataAsString: () => { if (this.panne) { this.panne = false; throw new Error('Service indisponible'); } return this.c; } }; } getUrl() { return 'https://drive/' + this.id; } setContent(c) { this.c = c; } }
  class Dossier {
    constructor(n) { this.n = n; this.id = 'd' + ++id; this.d = []; this.f = []; }
    getId() { return this.id; } getName() { return this.n; } getUrl() { return 'https://drive/' + this.id; }
    getFolders() { return iter(this.d); } getFiles() { return iter(this.f); }
    getFoldersByName(n) { return iter(this.d.filter(x => x.n === n)); } getFilesByName(n) { return iter(this.f.filter(x => x.n === n)); }
    createFolder(n) { const x = new Dossier(n); this.d.push(x); return x; } createFile(n, c, t) { const x = new Fichier(n, c, t); this.f.push(x); return x; }
  }
  const verrou = { pris: false }, memoire = {};
  const racine = new Dossier('Kickoff'), feuilles = {}, declencheurs = [], documents = {};
  const classeur = { getSheetByName: n => feuilles[n] || null, insertSheet: n => (feuilles[n] = new Feuille(n)), getId: () => 'sheet1', getUrl: () => 'https://sheet' };
  const tally = new Feuille('Tally'); tally.c = reponses;
  const regle = () => { const x = { requireValueInList: l => { x.liste = l; return x; }, setAllowInvalid: () => x, build: () => x }; return x; };
  const FausseDate = maintenant ? class extends Date { constructor(...a) { super(...(a.length ? a : [maintenant])); } } : Date;
  const g = vm.createContext({
    Date: FausseDate, JSON, Logger: { log() {} },
    SpreadsheetApp: { getActiveSpreadsheet: () => classeur, openById: () => ({ getSheets: () => [tally] }), newDataValidation: regle, flush() {}, ProtectionType: { RANGE: 1 } },
    DriveApp: { getFileById: () => ({ getParents: () => iter([racine]) }), getFolderById: () => racine, getRootFolder: () => racine },
    DocumentApp: { openById: i => documents[i] },
    LockService: { getDocumentLock: () => ({ tryLock: () => !verrou.pris && (verrou.pris = true), releaseLock() { verrou.pris = false; } }), getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    PropertiesService: { getDocumentProperties: () => ({ getProperties: () => ({ ...memoire }), setProperty: (c, v) => { memoire[c] = v; } }) },
    ScriptApp: { getProjectTriggers: () => declencheurs, newTrigger: h => ({ timeBased: () => ({ everyMinutes: m => ({ create: () => declencheurs.push({ m, getHandlerFunction: () => h }) }) }) }) },
  });
  vm.runInContext(code, g);
  g.REGLAGES.REPONSES_ID = 'tally';
  // Un Google Doc réduit à son tableau : [[intitulé, réponse], …]
  const creerDoc = (dossier, nom, lignes, maj = 1) => {
    const f = dossier.createFile(nom, '', 'application/vnd.google-apps.document'); f.maj = maj;
    const cellule = (l, k) => ({ getText: () => lignes[l][k], setText: v => { lignes[l][k] = v; } });
    const tableau = { getNumRows: () => lignes.length, getRow: l => ({ getNumCells: () => lignes[l].length, getCell: k => cellule(l, k) }) };
    documents[f.id] = { getBody: () => ({ getTables: () => [tableau] }), saveAndClose() {}, lignes };
    return documents[f.id];
  };
  return { g, feuilles, racine, declencheurs, tally, creerDoc, documents, verrou };
}
const REPONSES = [
  ['Submission ID', 'Respondent ID', 'Submitted at', 'Prénom', 'Équipe', 'Irritant ou opportunité ?', 'Titre, en une ligne', 'Situation concrète', 'Fréquence et temps perdu', 'Qu\'est-ce qui serait mieux ?', 'Données disponibles et autorisées ?', 'Aujourd\'hui, à quelle fréquence utilisez-vous l\'IA au travail ?', 'À quel point êtes-vous à l\'aise avec l\'IA ?'],
  ['aaa', 'r1', '2027-01-06', 'Camille', 'Support', 'Irritant, quelque chose qui agace', 'Comptes rendus', 'Refaits à la main', 'Toutes les semaines', 'Un modèle', 'Oui', 'Jamais', '3'],
  ['bbb', 'r2', '2027-01-07', 'zoe', 'R&D', 'Opportunité, quelque chose qu\'on aimerait faire', 'Guide revendeur', '=1+1', '', '', 'Je ne sais pas', 'Chaque jour', '9'],
  ['ccc', 'r3', '2027-01-07', 'Alex', 'Vente', 'Irritant', 'Devis', 'Trop longs', '', '', 'Non', '', ''],
  ['ddd', 'r4', '2027-01-07', 'Nouveau', 'Vente', 'Irritant', '', '', '', '', '', '', ''],
];
const remplir = (feuilles) => { feuilles['Participants'].c.push(['Camille', 'Support', '3', 'participant', 'français'], ['Zoé', 'R&D', '5', 'appui R&D', 'français'], ['Alex', 'Vente', '1', 'participant', 'français'], ['Alex', 'Support', '2', 'participant', 'français']); };

test('installer crée onglets, dossiers, numéros et deux déclencheurs, même relancé', () => {
  const { g, feuilles, racine, declencheurs } = fauxGoogle();
  g.installer(); g.installer();
  assert.deepEqual(Object.keys(feuilles).sort(), ['Participants', 'Projets', 'Remontées', 'Sujets']);
  assert.deepEqual(racine.d.map(d => d.n), ['Projets', 'Copies', 'Galerie', 'Demandes']);
  assert.deepEqual(declencheurs.map(d => [d.getHandlerFunction(), d.m]), [['toutesLesDixMinutes', 10], ['traiterDemandes', 1]]);
  assert.equal(feuilles['Projets'].protections.length, 1);
  assert.equal(feuilles['Projets'].protections[0].alerte, true);
  assert.equal(feuilles['Projets'].formats[0], '"P"000');
  assert.equal(feuilles['Projets'].formats[5], '@');
  const config = JSON.parse(racine.f.find(f => f.n === 'config-kickoff.json').c);
  assert.equal(config.sheet_id, 'sheet1');
  assert.equal(config.dossier_demandes_id, racine.d[3].id);
});

test('installer refuse de toucher un onglet dont les colonnes ont changé', () => {
  const { g, feuilles } = fauxGoogle();
  g.installer();
  feuilles['Projets'].c[0][3] = 'Mon titre à moi';
  assert.throws(() => g.installer(), /colonnes ont changé/);
});

test('les réponses Tally deviennent des sujets numérotés, avec la bonne table, une seule fois', () => {
  const { g, feuilles } = fauxGoogle({ reponses: REPONSES });
  g.installer(); remplir(feuilles);
  assert.equal(g.importerSujets(), 3);
  assert.equal(g.importerSujets(), 0);
  const s = g.lire_(feuilles['Sujets']);
  assert.deepEqual(Array.from(s, x => [x['numéro'], x['titre'], x['type'], x['table'], x['données']]), [
    ['S001', 'Comptes rendus', 'irritant', '3', 'oui'],
    ['S002', 'Guide revendeur', 'opportunité', '5', 'je ne sais pas'],
    ['S003', 'Devis', 'irritant', '1', 'non'],
  ]);
  assert.equal(s[0]['situation'], 'Refaits à la main');
  assert.equal(s[0]['ce qui serait mieux'], 'Un modèle');
});

test('les réponses personnelles ne passent pas dans le Sheet central', () => {
  const { g, feuilles, racine } = fauxGoogle({ reponses: REPONSES });
  g.installer(); remplir(feuilles); g.toutesLesDixMinutes();
  const copie = racine.d.find(d => d.n === 'Copies').f[0].c;
  assert.ok(!copie.includes('Jamais') && !copie.includes('Chaque jour'));
});

test('après 11 h 05 le 14 janvier, plus d’import, mais la copie continue', () => {
  const { g, feuilles, racine } = fauxGoogle({ reponses: REPONSES, maintenant: '2027-01-14T11:30:00+01:00' });
  g.installer(); g.toutesLesDixMinutes();
  assert.equal(g.lire_(feuilles['Sujets']).length, 0);
  assert.ok(racine.d.find(d => d.n === 'Copies').f[0].c.includes('2027-01-14'));
});

test('la copie liste les fichiers de chaque projet et garde le même fichier', () => {
  const { g, feuilles, racine } = fauxGoogle();
  g.installer();
  feuilles['Projets'].c.push(['=ROW()-1', 'T3-K7QF', '3']);
  racine.d[0].createFolder('P001 - Comptes rendus').createFile('capture.png', 'xxxx', 'image/png');
  const id = racine.d[1].f[0].id;
  g.exporter();
  assert.equal(racine.d[1].f.length, 1);
  assert.equal(racine.d[1].f[0].id, id);
  const d = JSON.parse(racine.d[1].f[0].c);
  assert.equal(d.Projets[0]['numéro'], 'P001');
  assert.equal(d.fichiers.P001[0].nom, 'capture.png');
});

const projet = (o) => ['numéro', 'clé', 'table', 'binôme', 'appui R&D', 'sujet', 'titre', 'statut', 'point 14h30', 'phrase de résultat', 'type', 'état', 'gain',
  'avant → après', 'retour du testeur', 'retour du groupe', 'suite', 'responsable', 'première action', 'dossier', 'fiche sujet', 'prototype', 'coup de cœur', 'fiche résultat']
  .map(c => c === 'numéro' ? '=ROW()-1' : o[c] || '');

test('la fiche résultat fait foi : une correction dans le Google Doc arrive dans le Sheet', () => {
  const { g, feuilles, racine, creerDoc } = fauxGoogle();
  g.installer();
  feuilles['Projets'].c.push(projet({ clé: 'T3-A', statut: 'terminé', gain: 'temps', 'phrase de résultat': 'Ancienne phrase', responsable: 'Noa', 'retour du groupe': 'Un accès au dossier' }));
  const d = racine.d[0].createFolder('P001 - Comptes rendus');
  creerDoc(d, 'P001 - fiche sujet', [['Phrase de résultat', 'ne pas lire ici']], 9);
  const doc = creerDoc(d, 'P001 - fiche résultat', [['Phrase de résultat', 'Nouvelle phrase'], ['Gain (temps, mieux ou nouveau)', 'Mieux, et plus clair'],
    ['Suite (je l’utilise dès demain, …)', "je l'utilise dès demain"], ['Responsable', 'à compléter'], ['Retour du groupe : que faut-il ?', ''], ['Une ligne ajoutée', 'libre'], ['seule']]);
  g.exporter();
  const p = JSON.parse(racine.d[1].f[0].c).Projets[0];
  assert.equal(p['phrase de résultat'], 'Nouvelle phrase');
  assert.equal(p.gain, 'mieux');
  assert.equal(p.suite, 'je l’utilise dès demain');
  assert.equal(p.responsable, 'Noa');                        // « à compléter » n'efface pas le Sheet
  assert.equal(doc.lignes[4][1], 'Un accès au dossier');     // la case vide de la fiche se remplit
  assert.match(p['fiche résultat'], /^https:/);
  assert.equal(p.statut, 'terminé');
  assert.equal(g.synchroniserFiches(), 0);                   // rien à refaire au passage suivant
});

test('fiche en anglais, choix inconnu, fiche illisible : le reste continue', () => {
  const { g, feuilles, racine, creerDoc, documents } = fauxGoogle();
  g.installer();
  feuilles['Projets'].c.push(projet({ clé: 'T6-A' }), projet({ clé: 'T6-B', gain: 'nouveau' }), projet({ clé: 'T6-C' }));
  const [a, b, c] = ['P001 - A', 'P002 - B', 'P003 - C'].map(n => racine.d[0].createFolder(n));
  creerDoc(a, 'P001 - fiche résultat', [['Result in one line', 'x']]);
  documents[a.f[0].id] = null;                               // Google refuse de l'ouvrir
  creerDoc(b, 'P002 - fiche résultat', [['Gain', 'argent'], ['Status', 'en partie (partial)']]);
  creerDoc(c, 'P003 - fiche résultat', [['Gain', 'temps']], 1);
  creerDoc(c, 'P003 - Fiche Résultat v2', [['Gain', 'temps (time)'], ['Before → after', '45 min → 10 min']], 2);
  g.exporter();
  const p = JSON.parse(racine.d[1].f[0].c).Projets;
  assert.equal(p[1].gain, 'nouveau');
  assert.equal(p[1]['état'], 'en partie');
  assert.equal(p[2].gain, 'temps');
  assert.equal(p[2]['avant → après'], '45 min → 10 min');    // la version la plus récente
});

const deposer = (racine, demande, nom = 'demande.json') =>
  racine.d[3].createFile(nom, typeof demande === 'string' ? demande : JSON.stringify(demande), 'application/json');

test('une demande devient une ligne numérotée, avec son dossier', () => {
  const { g, feuilles, racine } = fauxGoogle();
  g.installer();
  deposer(racine, { onglet: 'Projets', lignes: [{ 'clé': 'T3-A', table: 3, titre: 'Devis / salon', 'binôme': '=1+1', 'numéro': 'P099', dossier: 'x', inconnue: 'y' }] });
  assert.equal(g.traiterDemandes(), 1);
  const p = g.lire_(feuilles['Projets'])[0];
  assert.deepEqual([p['numéro'], p['clé'], p.table, p['binôme']], ['P001', 'T3-A', '3', '=1+1']);
  assert.deepEqual(racine.d[0].d.map(d => d.n), ['P001 - Devis salon']);
  assert.equal(p.dossier, racine.d[0].d[0].getUrl());
});

test('la même demande, rejouée ou déposée deux fois, ne fait qu’une ligne', () => {
  const { g, feuilles, racine } = fauxGoogle();
  g.installer();
  const d = { onglet: 'Projets', lignes: [{ 'clé': 'T3-A', titre: 'Devis' }] };
  deposer(racine, d); deposer(racine, d);
  assert.equal(g.traiterDemandes(), 1);
  deposer(racine, d);
  assert.equal(g.traiterDemandes(), 0);
  assert.equal(g.lire_(feuilles['Projets']).length, 1);
  assert.equal(racine.d[0].d.length, 1);
});

test('une demande mal écrite est refusée avec la raison, sans bloquer les autres', () => {
  const { g, feuilles, racine } = fauxGoogle();
  g.installer();
  deposer(racine, 'bonjour', 'a.json');
  deposer(racine, { onglet: 'Participants', lignes: [{ 'clé': 'x' }] }, 'b.json');
  deposer(racine, { onglet: 'Remontées', lignes: [{ contenu: 'sans clé' }] }, 'c.json');
  deposer(racine, { onglet: 'Remontées', lignes: [{ 'clé': 'R1', type: 'astuce', contenu: 'Demander un exemple' }] }, 'd.json');
  assert.equal(g.traiterDemandes(), 1);
  assert.equal(g.traiterDemandes(), 0);
  assert.deepEqual(racine.d[3].f.map(f => f.n).filter(n => n.startsWith('REFUS')), ['REFUS - a.json.txt', 'REFUS - b.json.txt', 'REFUS - c.json.txt']);
  assert.equal(g.lire_(feuilles['Remontées'])[0].contenu, 'Demander un exemple');
});

test('Google en panne ou verrou déjà pris : la demande passe la fois suivante', () => {
  const { g, feuilles, racine, verrou } = fauxGoogle();
  g.installer();
  const f = deposer(racine, { onglet: 'Projets', lignes: [{ 'clé': 'T1-A' }] });
  f.panne = true;
  assert.equal(g.traiterDemandes(), 0);
  assert.equal(verrou.pris, false);                          // le verrou est toujours rendu
  verrou.pris = true;
  assert.equal(g.traiterDemandes(), 0);
  verrou.pris = false;
  assert.equal(g.traiterDemandes(), 1);
  assert.equal(g.lire_(feuilles['Projets'])[0]['numéro'], 'P001');
});
