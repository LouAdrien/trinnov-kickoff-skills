/**
 * Kickoff 2027 : script du Google Sheet central.
 *
 * À coller une seule fois dans le Sheet : Extensions > Apps Script, puis exécuter « installer ».
 * Il crée les onglets, les listes de choix, les numéros automatiques et les dossiers Drive.
 * Ensuite, toutes les 10 minutes, il range les réponses Tally dans « Sujets »
 * et écrit une copie complète des données dans le dossier « Copies ».
 *
 * Il ne supprime jamais rien. On peut relancer « installer » sans perdre de données.
 */

var REGLAGES = {
  // Dossier Drive du kickoff (l'identifiant à la fin de son lien). Vide : le dossier où se trouve ce Sheet.
  DOSSIER_ID: '',
  // Après cette date, on n'importe plus les réponses Tally (les tables écrivent alors dans « Sujets »).
  FIN_IMPORT: '2027-01-14T11:05:00+01:00',
  MINUTES: 10,
  // Identifiant du Google Sheet PRIVÉ où Tally écrit les réponses. Il reste séparé, car il contient
  // des réponses personnelles (confiance, usage de l'IA) et le Sheet central est ouvert à tous les binômes.
  REPONSES_ID: ''
};

var COLONNES = {
  'Participants': ['prénom', 'équipe', 'table', 'rôle', 'langue'],
  'Sujets': ['numéro', 'clé', 'titre', 'type', 'situation', 'fréquence et temps perdu', 'ce qui serait mieux',
    'données', 'proposé par', 'équipe', 'table', 'votes', 'choisi', 'source'],
  'Projets': ['numéro', 'clé', 'table', 'binôme', 'appui R&D', 'sujet', 'titre', 'statut', 'point 14h30',
    'phrase de résultat', 'type', 'état', 'gain', 'avant → après', 'retour du testeur', 'retour du groupe',
    'suite', 'responsable', 'première action', 'dossier', 'fiche', 'prototype', 'coup de cœur'],
  'Remontées': ['clé', 'projet', 'table', 'moment', 'type', 'contenu', 'réponse souhaitée', 'prénom']
};

var CHOIX = {
  'Participants': { 'rôle': ['participant', 'appui R&D', 'animateur'], 'langue': ['français', 'anglais'] },
  'Sujets': { 'type': ['irritant', 'opportunité'], 'données': ['oui', 'non', 'je ne sais pas'],
    'choisi': ['oui', 'non'], 'source': ['formulaire', 'board', 'table'] },
  'Projets': { 'statut': ['fiche', 'construction', 'test', 'terminé', 'abandonné'],
    'point 14h30': ['vert', 'orange', 'rouge'],
    'type': ['skill', 'artefact', 'Lovable', 'app locale'],
    'état': ['marche', 'en partie', 'bloqué'],
    'gain': ['temps', 'mieux', 'nouveau'],
    'suite': ['je l’utilise dès demain', 'à améliorer', 'à partager', 'on arrête'] },
  'Remontées': { 'moment': ['matin', '14h30', 'résultat', 'groupe'],
    'type': ['apprentissage', 'question', 'accès manquant', 'astuce', 'envie d’aider'],
    'réponse souhaitée': ['oui', 'non'] }
};

// Lettre du numéro automatique. Le numéro vient de la place de la ligne : ligne 2 = 001.
var PREFIXES = { 'Sujets': 'S', 'Projets': 'P' };

// Pour chaque colonne de « Sujets », des mots à chercher dans les questions du formulaire Tally (FR puis EN).
var QUESTIONS = {
  'clé': ['submission id', 'id de soumission', 'identifiant de la réponse'],
  'proposé par': ['prénom', 'first name'],
  'équipe': ['équipe', 'team'],
  'type': ['irritant ou opportunité', 'pain point or opportunity'],
  'titre': ['titre', 'title'],
  'situation': ['situation concrète', 'concrete situation'],
  'fréquence et temps perdu': ['fréquence', 'how often'],
  'ce qui serait mieux': ['serait mieux', 'would be better'],
  'données': ['données', 'data available']
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kickoff')
    .addItem('Installer ou réparer', 'installer')
    .addItem('Importer les réponses maintenant', 'importerSujets')
    .addItem('Copier les données maintenant', 'exporter')
    .addToUi();
}

function installer() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(COLONNES).forEach(function (nom) { installerOnglet_(classeur, nom); });
  var racine = dossierRacine_(classeur);
  var dossiers = {};
  ['Projets', 'Copies', 'Galerie'].forEach(function (nom) { dossiers[nom] = sousDossier_(racine, nom); });
  installerDeclencheur_();
  var config = {
    sheet_id: classeur.getId(),
    sheet_url: classeur.getUrl(),
    dossier_kickoff_url: racine.getUrl(),
    dossier_projets_id: dossiers.Projets.getId(),
    dossier_projets_url: dossiers.Projets.getUrl()
  };
  ecrireFichier_(racine, 'config-kickoff.json', JSON.stringify(config, null, 2));
  Logger.log(JSON.stringify(config, null, 2));
  exporter();
  return config;
}

function installerOnglet_(classeur, nom) {
  var colonnes = COLONNES[nom];
  var feuille = classeur.getSheetByName(nom) || classeur.insertSheet(nom);
  var entete = feuille.getRange(1, 1, 1, colonnes.length);
  var actuelle = entete.getDisplayValues()[0];
  var differente = actuelle.some(function (v, i) { return v !== '' && v !== colonnes[i]; });
  if (differente) throw new Error('Onglet « ' + nom + ' » : les colonnes ont changé. Rien n’a été modifié.');
  entete.setValues([colonnes]).setFontWeight('bold').setBackground('#1F2A44').setFontColor('#FFFFFF');
  feuille.setFrozenRows(1);
  var lignes = feuille.getMaxRows() - 1;
  // Tout en texte : « 1/2 » ou « 10-12 » ne doit pas devenir une date, ni « = » une formule.
  feuille.getRange(2, 1, lignes, colonnes.length).setNumberFormat('@').setVerticalAlignment('top').setWrap(true);
  if (PREFIXES[nom]) {
    var numeros = feuille.getRange(2, 1, lignes, 1);
    numeros.setNumberFormat('"' + PREFIXES[nom] + '"000').setFontWeight('bold');
    var dejaProtege = feuille.getProtections(SpreadsheetApp.ProtectionType.RANGE).length > 0;
    if (!dejaProtege) {
      feuille.getRange(1, 1, feuille.getMaxRows(), 2).protect()
        .setDescription('Numéros automatiques : ne pas trier, ne pas supprimer de ligne').setWarningOnly(true);
    }
  }
  var choix = CHOIX[nom] || {};
  Object.keys(choix).forEach(function (colonne) {
    var regle = SpreadsheetApp.newDataValidation().requireValueInList(choix[colonne], true).setAllowInvalid(true).build();
    feuille.getRange(2, colonnes.indexOf(colonne) + 1, lignes, 1).setDataValidation(regle);
  });
}

/** Ajoute dans « Sujets » les réponses Tally qui n'y sont pas encore. Renvoie le nombre d'ajouts. */
function importerSujets() {
  var verrou = LockService.getDocumentLock();
  if (!verrou.tryLock(20000)) return 0;
  try {
    var classeur = SpreadsheetApp.getActiveSpreadsheet();
    if (!REGLAGES.REPONSES_ID) return 0;
    var source = SpreadsheetApp.openById(REGLAGES.REPONSES_ID).getSheets()[0];
    if (source.getLastRow() < 2) return 0;
    var valeurs = source.getDataRange().getDisplayValues();
    var place = reperer_(valeurs[0]);
    if (place['titre'] === undefined) throw new Error('Colonne « titre » introuvable dans les réponses Tally.');
    var cible = classeur.getSheetByName('Sujets');
    var connues = {};
    lire_(cible).forEach(function (l) { connues[l['clé']] = true; });
    var tables = tablesParPersonne_(classeur);
    var ajouts = [];
    valeurs.slice(1).forEach(function (ligne, i) {
      function v(nom) { return place[nom] === undefined ? '' : String(ligne[place[nom]] || '').trim(); }
      if (!v('titre') && !v('situation')) return;
      var cle = v('clé') || ('ligne-' + (i + 2));
      if (connues[cle]) return;
      connues[cle] = true;
      ajouts.push(COLONNES['Sujets'].map(function (colonne) {
        if (colonne === 'numéro') return '';
        if (colonne === 'clé') return cle;
        if (colonne === 'type') return normaliserType_(v('type'));
        if (colonne === 'données') return normaliserDonnees_(v('données'));
        if (colonne === 'table') return tables[cleTexte_(v('proposé par') + '|' + v('équipe'))] || tables[cleTexte_(v('proposé par'))] || '';
        if (colonne === 'source') return 'formulaire';
        return v(colonne);
      }));
    });
    if (ajouts.length) {
      var debut = cible.getLastRow() + 1;
      cible.getRange(debut, 1, ajouts.length, COLONNES['Sujets'].length).setValues(ajouts);
      cible.getRange(debut, 1, ajouts.length, 1).setFormula('=ROW()-1');
    }
    return ajouts.length;
  } finally {
    verrou.releaseLock();
  }
}

/** Écrit toutes les données, et la liste des fichiers de chaque projet, dans Copies/donnees.json. */
function exporter() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  var racine = dossierRacine_(classeur);
  var donnees = { genere_le: new Date().toISOString(), fichiers: {} };
  Object.keys(COLONNES).forEach(function (nom) { donnees[nom] = lire_(classeur.getSheetByName(nom)); });
  var dossiers = sousDossier_(racine, 'Projets').getFolders();
  while (dossiers.hasNext()) {
    var dossier = dossiers.next();
    var numero = (dossier.getName().match(/^P\d{3,}/) || [])[0];
    if (!numero) continue;
    donnees.fichiers[numero] = donnees.fichiers[numero] || [];
    var fichiers = dossier.getFiles();
    while (fichiers.hasNext()) {
      var f = fichiers.next();
      donnees.fichiers[numero].push({ id: f.getId(), nom: f.getName(), type: f.getMimeType(), taille: f.getSize(), url: f.getUrl() });
    }
  }
  ecrireFichier_(sousDossier_(racine, 'Copies'), 'donnees.json', JSON.stringify(donnees, null, 1));
  return donnees;
}

function toutesLesDixMinutes() {
  if (new Date() < new Date(REGLAGES.FIN_IMPORT)) importerSujets();
  exporter();
}

function installerDeclencheur_() {
  var existe = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'toutesLesDixMinutes'; });
  if (!existe) ScriptApp.newTrigger('toutesLesDixMinutes').timeBased().everyMinutes(REGLAGES.MINUTES).create();
}

// ---- Petits outils ----

function lire_(feuille) {
  if (!feuille || feuille.getLastRow() < 2) return [];
  var valeurs = feuille.getDataRange().getDisplayValues();
  var noms = valeurs[0];
  return valeurs.slice(1).map(function (ligne) {
    var objet = {};
    noms.forEach(function (nom, i) { if (nom) objet[nom] = ligne[i]; });
    return objet;
  }).filter(function (o) { return Object.keys(o).some(function (k) { return k !== 'numéro' && o[k] !== ''; }); });
}

function reperer_(entetes) {
  var place = {};
  Object.keys(QUESTIONS).forEach(function (colonne) {
    QUESTIONS[colonne].some(function (mot) {
      for (var i = 0; i < entetes.length; i++) {
        var dejaPris = Object.keys(place).some(function (k) { return place[k] === i; });
        if (!dejaPris && entetes[i].toLowerCase().indexOf(mot) !== -1) { place[colonne] = i; return true; }
      }
      return false;
    });
  });
  return place;
}

function tablesParPersonne_(classeur) {
  var tables = {}, vus = {};
  lire_(classeur.getSheetByName('Participants')).forEach(function (p) {
    tables[cleTexte_(p['prénom'] + '|' + p['équipe'])] = p['table'];
    var seul = cleTexte_(p['prénom']);
    vus[seul] = (vus[seul] || 0) + 1;
    tables[seul] = vus[seul] === 1 ? p['table'] : ''; // deux personnes au même prénom : on ne devine pas
  });
  return tables;
}

function cleTexte_(t) {
  return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function normaliserType_(t) {
  var x = cleTexte_(t);
  if (x.indexOf('opportuni') !== -1) return 'opportunité';
  return x ? 'irritant' : '';
}

function normaliserDonnees_(t) {
  var x = cleTexte_(t);
  if (/^(oui|yes)/.test(x)) return 'oui';
  if (/^(non|no)\b/.test(x)) return 'non';
  return x ? 'je ne sais pas' : '';
}

function dossierRacine_(classeur) {
  if (REGLAGES.DOSSIER_ID) return DriveApp.getFolderById(REGLAGES.DOSSIER_ID);
  var parents = DriveApp.getFileById(classeur.getId()).getParents();
  return parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
}

function sousDossier_(parent, nom) {
  var trouves = parent.getFoldersByName(nom);
  return trouves.hasNext() ? trouves.next() : parent.createFolder(nom);
}

function ecrireFichier_(dossier, nom, contenu) {
  var trouves = dossier.getFilesByName(nom);
  if (trouves.hasNext()) trouves.next().setContent(contenu); else dossier.createFile(nom, contenu, 'application/json');
}
