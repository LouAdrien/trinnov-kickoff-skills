// Exécute assets/kickoff.gs sur un faux Google Sheet et un faux Drive, en mémoire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fauxGoogle } from './aide/google.mjs';

const REPONSES = [
  ['Submission ID', 'Respondent ID', 'Submitted at', 'Prénom', 'Équipe', 'Irritant ou opportunité ?', 'Titre, en une ligne', 'Situation concrète', 'Fréquence et temps perdu', 'Qu\'est-ce qui serait mieux ?', 'Données disponibles et autorisées ?', 'Aujourd\'hui, à quelle fréquence utilisez-vous l\'IA au travail ?', 'À quel point êtes-vous à l\'aise avec l\'IA ?'],
  ['aaa', 'r1', '2027-01-06', 'Camille', 'Support', 'Irritant, quelque chose qui agace', 'Comptes rendus', 'Refaits à la main', 'Toutes les semaines', 'Un modèle', 'Oui', 'Jamais', '3'],
  ['bbb', 'r2', '2027-01-07', 'zoe', 'R&D', 'Opportunité, quelque chose qu\'on aimerait faire', 'Guide revendeur', '=1+1', '', '', 'Je ne sais pas', 'Chaque jour', '9'],
  ['ccc', 'r3', '2027-01-07', 'Alex', 'Vente', 'Irritant', 'Devis', 'Trop longs', '', '', 'Non', '', ''],
  ['ddd', 'r4', '2027-01-07', 'Nouveau', 'Vente', 'Irritant', '', '', '', '', '', '', ''],
];
const remplir = (feuilles) => { feuilles['Participants'].c.push(['Camille', 'Support', '3', 'participant', 'français'], ['Zoé', 'R&D', '5', 'appui R&D', 'français'], ['Alex', 'Vente', '1', 'participant', 'français'], ['Alex', 'Support', '2', 'participant', 'français']); };

/** Ajoute des projets par le haut de l'onglet d'ajout, puis complète leur ligne dans « Projets ». */
const inscrire = (g, feuilles, ...projets) => projets.forEach(o => {
  const colonnes = g.INSCRIPTIONS['Projets'].colonnes, ajouts = feuilles['Nouveaux projets'];
  ajouts.insertRowsAfter(1, 1);
  ajouts.c[1] = colonnes.map(c => o[c] || '');
  const ligne = feuilles['Projets'].c.findIndex((_, i) => i && feuilles['Projets'].valeur(i, 1) === o['clé']);
  Object.keys(o).filter(c => !colonnes.includes(c)).forEach(c => { feuilles['Projets'].c[ligne][g.COLONNES['Projets'].indexOf(c)] = o[c]; });
});

test('installer crée onglets, dossiers, numéros et un déclencheur, même relancé', () => {
  const { g, feuilles, racine, declencheurs } = fauxGoogle();
  g.installer(); g.installer();
  assert.deepEqual(Object.keys(feuilles).sort(), ['Nouveaux projets', 'Nouveaux sujets', 'Participants', 'Projets', 'Remontées', 'Sujets']);
  assert.deepEqual(racine.d.map(d => d.n), ['Projets', 'Copies', 'Galerie']);
  assert.deepEqual(declencheurs.map(d => [d.getHandlerFunction(), d.m]), [['toutesLesDixMinutes', 10]]);
  assert.equal(feuilles['Projets'].protections.length, 1);
  assert.equal(feuilles['Projets'].protections[0].alerte, true);
  assert.equal(feuilles['Projets'].formats[0], '"P"000');
  assert.equal(feuilles['Projets'].formats[9], '@');
  const config = JSON.parse(racine.f.find(f => f.n === 'config-kickoff.json').c);
  assert.equal(config.sheet_id, 'sheet1');
  assert.equal(config.dossier_projets_id, racine.d[0].id);
  assert.equal(config.feuille_nouveaux_projets, feuilles['Nouveaux projets'].id);
  assert.equal(config.feuille_nouveaux_sujets, feuilles['Nouveaux sujets'].id);
  assert.equal(config.feuille_remontees, feuilles['Remontées'].id);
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

test('deux personnes au même prénom : la bonne table avec une initiale, aucune table en cas de doute', () => {
  const { g, feuilles } = fauxGoogle();
  g.installer();
  feuilles['Participants'].c.push(['Camille D.', 'Vente', '3', 'participant', 'français'], ['Camille R.', 'Vente', '4', 'participant', 'français'],
    ['Camille V.', 'Support', '5', 'participant', 'français et anglais'], ['Noa', 'Support', '6', 'participant', 'français']);
  const tables = g.tablesParPersonne_(g.SpreadsheetApp.getActiveSpreadsheet());
  const table = (prenom, equipe) => g.tableDe_(tables, prenom, equipe);
  assert.equal(table('Camille D.', 'Vente'), '3');
  assert.equal(table('camille r', 'Vente'), '4');
  assert.equal(table('Camille Durand', 'Vente'), '3');
  assert.equal(table('Camille', 'Support'), '5');
  assert.equal(table('Camille', 'Vente'), '');
  assert.equal(table('Camille', ''), '');
  assert.equal(table('Noa Petit', ''), '6');
  assert.equal(table('Inconnu', 'Vente'), '');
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
  inscrire(g, feuilles, { clé: 'T3-K7QF', table: '3' });
  racine.d[0].createFolder('P001 - Comptes rendus').createFile('capture.png', 'xxxx', 'image/png');
  const id = racine.d[1].f[0].id;
  g.exporter();
  assert.equal(racine.d[1].f.length, 1);
  assert.equal(racine.d[1].f[0].id, id);
  const d = JSON.parse(racine.d[1].f[0].c);
  assert.equal(d.Projets[0]['numéro'], 'P001');
  assert.equal(d.fichiers.P001[0].nom, 'capture.png');
});

test('la fiche résultat fait foi : une correction dans le Google Doc arrive dans le Sheet', () => {
  const { g, feuilles, racine, creerDoc } = fauxGoogle();
  g.installer();
  inscrire(g, feuilles, { clé: 'T3-A', statut: 'terminé', gain: 'temps', 'phrase de résultat': 'Ancienne phrase', responsable: 'Noa', 'retour du groupe': 'Un accès au dossier' });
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
  inscrire(g, feuilles, { clé: 'T6-A' }, { clé: 'T6-B', gain: 'nouveau' }, { clé: 'T6-C' });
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

test('relancer « installer » garde les lignes, les numéros et les corrections', () => {
  const { g, feuilles } = fauxGoogle();
  g.installer();
  inscrire(g, feuilles, { clé: 'A', titre: 'Devis' }, { clé: 'B', titre: 'Salon' });
  feuilles['Projets'].c[1][6] = 'Devis corrigé';
  g.installer();
  assert.deepEqual(Array.from(g.lire_(feuilles['Projets']), p => [p['numéro'], p['clé'], p.titre]), [['P001', 'A', 'Devis corrigé'], ['P002', 'B', 'Salon']]);
});

test('verrou déjà pris : l’import attend le passage suivant', () => {
  const { g, feuilles, verrou } = fauxGoogle({ reponses: REPONSES });
  g.installer(); verrou.pris = true;
  assert.equal(g.importerSujets(), 0);
  verrou.pris = false;
  assert.equal(g.importerSujets(), 3);
  assert.equal(verrou.pris, false);                          // le verrou est toujours rendu
  assert.equal(g.lire_(feuilles['Sujets']).length, 3);
});
