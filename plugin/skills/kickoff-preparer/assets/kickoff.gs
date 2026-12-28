/**
 * Kickoff 2027 : script du Google Sheet central.
 *
 * À coller une seule fois dans le Sheet : Extensions > Apps Script, puis exécuter « installer ».
 * Il crée les onglets, les listes de choix, les numéros automatiques et les dossiers Drive.
 *
 * Les nouvelles lignes n'attendent pas ce script. Claude crée une ligne en haut de « Nouveaux projets » ou de
 * « Nouveaux sujets » et la remplit dans le même appel : il ne touche jamais une ligne existante. Des formules
 * donnent le numéro selon l'ordre d'arrivée et affichent la ligne dans « Projets » ou « Sujets », où elle ne bouge plus.
 *
 * Toutes les 10 minutes, il range les réponses Tally dans « Sujets »,
 * reprend les corrections faites dans les fiches résultat (Google Docs)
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
    'suite', 'responsable', 'première action', 'dossier', 'fiche sujet', 'prototype', 'coup de cœur', 'fiche résultat'],
  'Remontées': ['clé', 'projet', 'table', 'moment', 'type', 'contenu', 'réponse souhaitée', 'prénom']
};

var CHOIX = {
  'Participants': { 'rôle': ['participant', 'appui R&D', 'animateur'], 'langue': ['français', 'anglais', 'français et anglais'] },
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

// Onglets où l'on ajoute : la ligne la plus récente est en haut. « lignes » : nombre de numéros prêts d'avance.
var INSCRIPTIONS = {
  'Projets': { onglet: 'Nouveaux projets', lignes: 150,
    colonnes: ['clé', 'table', 'binôme', 'appui R&D', 'sujet', 'titre', 'statut'] },
  'Sujets': { onglet: 'Nouveaux sujets', lignes: 500,
    colonnes: ['clé', 'titre', 'type', 'situation', 'fréquence et temps perdu', 'ce qui serait mieux',
      'données', 'proposé par', 'équipe', 'table', 'source'] }
};

// Lettre du numéro automatique. Le numéro vient de la place de la ligne : ligne 2 = 001.
var PREFIXES = { 'Sujets': 'S', 'Projets': 'P' };

// Fiche résultat : début de l'intitulé de chaque ligne du tableau (FR puis EN), pour chaque colonne de « Projets ».
var FICHE_RESULTAT = {
  'phrase de résultat': ['phrase de résultat', 'result in one line'],
  'type': ['type'],
  'état': ['état', 'status'],
  'gain': ['gain'],
  'avant → après': ['avant → après', 'before → after'],
  'retour du testeur': ['retour du testeur', 'tester feedback'],
  'retour du groupe': ['retour du groupe', 'group feedback'],
  'suite': ['suite', 'next step'],
  'responsable': ['responsable', 'owner'],
  'première action': ['première action', 'first action'],
  'prototype': ['lien du prototype', 'prototype link']
};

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
  Object.keys(INSCRIPTIONS).forEach(function (nom) { installerInscriptions_(classeur, nom); });
  var racine = dossierRacine_(classeur);
  var dossiers = {};
  ['Projets', 'Copies', 'Galerie'].forEach(function (nom) { dossiers[nom] = sousDossier_(racine, nom); });
  installerDeclencheur_();
  // Les skills lisent ce fichier dans Drive pour trouver le Sheet et les dossiers.
  var config = {
    sheet_id: classeur.getId(),
    sheet_url: classeur.getUrl(),
    dossier_kickoff_url: racine.getUrl(),
    dossier_projets_id: dossiers.Projets.getId(),
    dossier_projets_url: dossiers.Projets.getUrl(),
    feuille_nouveaux_projets: classeur.getSheetByName(INSCRIPTIONS['Projets'].onglet).getSheetId(),
    feuille_nouveaux_sujets: classeur.getSheetByName(INSCRIPTIONS['Sujets'].onglet).getSheetId(),
    feuille_remontees: classeur.getSheetByName('Remontées').getSheetId()
  };
  ecrireFichier_(racine, 'config-kickoff.json', JSON.stringify(config, null, 2));
  Logger.log(JSON.stringify(config, null, 2));
  exporter();
  return config;
}

/** Écrit les titres des colonnes. S'arrête sans rien changer si quelqu'un les a modifiés. */
function entete_(classeur, nom, colonnes) {
  var feuille = classeur.getSheetByName(nom) || classeur.insertSheet(nom);
  var entete = feuille.getRange(1, 1, 1, colonnes.length);
  var actuelle = entete.getDisplayValues()[0];
  var differente = actuelle.some(function (v, i) { return v !== '' && v !== colonnes[i]; });
  if (differente) throw new Error('Onglet « ' + nom + ' » : les colonnes ont changé. Rien n’a été modifié.');
  entete.setValues([colonnes]).setFontWeight('bold').setBackground('#1F2A44').setFontColor('#FFFFFF');
  feuille.setFrozenRows(1);
  feuille.getRange(2, 1, feuille.getMaxRows() - 1, colonnes.length).setVerticalAlignment('top').setWrap(true);
  return feuille;
}

function installerOnglet_(classeur, nom) {
  var colonnes = COLONNES[nom], feuille = entete_(classeur, nom, colonnes), lignes = feuille.getMaxRows() - 1;
  var calculees = INSCRIPTIONS[nom] ? INSCRIPTIONS[nom].colonnes.concat('numéro') : [];
  // Tout en texte : « 1/2 » ou « 10-12 » ne doit pas devenir une date, ni « = » une formule.
  // Sauf les colonnes calculées : une formule écrite dans une case de texte ne serait pas calculée.
  colonnes.forEach(function (colonne, i) {
    if (calculees.indexOf(colonne) === -1) feuille.getRange(2, i + 1, lignes, 1).setNumberFormat('@');
  });
  if (PREFIXES[nom]) {
    feuille.getRange(2, 1, lignes, 1).setNumberFormat('"' + PREFIXES[nom] + '"000').setFontWeight('bold');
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

/** Prépare l'onglet où l'on ajoute, et les formules qui affichent chaque ajout à sa place définitive. */
function installerInscriptions_(classeur, nom) {
  var i = INSCRIPTIONS[nom], ajouts = entete_(classeur, i.onglet, i.colonnes);
  ajouts.getRange(2, 1, ajouts.getMaxRows() - 1, i.colonnes.length).setNumberFormat('@');
  ajouts.getRange(1, 1).setNote('Une ligne par ajout, la plus récente en haut. Ne pas trier, ne pas supprimer de ligne.');
  // Dernière ligne remplie. Placée sur la ligne 1, elle ne bouge pas quand on ajoute une ligne en dessous.
  ajouts.getRange(1, i.colonnes.length + 1).setFormulas([['=MAX(FILTER(ROW(A:A);A:A<>""))']]);
  var cible = classeur.getSheetByName(nom);
  var dejaLa = cible.getRange(2, 1, i.lignes, 1).getFormulas().filter(function (l) { return l[0]; }).length;
  if (dejaLa >= i.lignes) return; // déjà prêt : on ne touche pas aux cases corrigées depuis
  // Le numéro en dernier : s'il est là, le reste de la ligne l'est aussi.
  i.colonnes.concat('numéro').forEach(function (colonne) {
    var formules = [];
    for (var ligne = dejaLa + 2; ligne < i.lignes + 2; ligne++) formules.push([formule_(i, colonne, ligne)]);
    cible.getRange(dejaLa + 2, COLONNES[nom].indexOf(colonne) + 1, formules.length, 1).setFormulas(formules);
  });
}

/**
 * Le premier ajout est tout en bas, le plus récent en haut. On compte donc depuis le bas : le rang d'un ajout
 * dépend seulement de ceux qui sont arrivés avant lui, et son numéro ne change plus.
 * Le point-virgule est compris par Google Sheets en français comme en anglais.
 */
function formule_(inscription, colonne, ligne) {
  if (colonne === 'numéro') return '=IF(B' + ligne + '="";"";ROW()-1)';
  var onglet = "'" + inscription.onglet + "'!";
  function lettre(n) { return String.fromCharCode(65 + n); }
  var derniere = onglet + '$' + lettre(inscription.colonnes.length) + '$1';
  var source = onglet + '$' + lettre(inscription.colonnes.indexOf(colonne)) + ':$' + lettre(inscription.colonnes.indexOf(colonne));
  return '=IF(ROW()>' + derniere + ';"";INDEX(' + source + ';' + derniere + '+2-ROW())&"")';
}

/**
 * Ajoute dans « Nouveaux sujets » les réponses Tally qui n'y sont pas encore. Renvoie le nombre d'ajouts.
 * S'arrête avant que les tables ajoutent leurs propres sujets : ici, créer et remplir se font en deux temps.
 */
function importerSujets() {
  if (new Date() >= new Date(REGLAGES.FIN_IMPORT)) return 0;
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
    var colonnes = INSCRIPTIONS['Sujets'].colonnes, cible = classeur.getSheetByName(INSCRIPTIONS['Sujets'].onglet);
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
      ajouts.push(colonnes.map(function (colonne) {
        if (colonne === 'clé') return cle;
        if (colonne === 'type') return normaliserType_(v('type'));
        if (colonne === 'données') return normaliserDonnees_(v('données'));
        if (colonne === 'table') return tableDe_(tables, v('proposé par'), v('équipe'));
        if (colonne === 'source') return 'formulaire';
        return v(colonne);
      }));
    });
    if (ajouts.length) {
      cible.insertRowsAfter(1, ajouts.length);
      cible.getRange(2, 1, ajouts.length, colonnes.length)
        .setNumberFormat('@').setFontWeight('normal').setBackground(null).setFontColor(null)
        .setValues(ajouts.reverse()); // la première réponse en bas : elle garde le plus petit numéro
    }
    return ajouts.length;
  } finally {
    SpreadsheetApp.flush(); // tout est écrit avant de laisser passer le suivant
    verrou.releaseLock();
  }
}

/**
 * Aligne « Projets » sur les fiches résultat. La fiche fait foi : une correction dans le Google Doc
 * arrive dans le Sheet. Une case vide de la fiche reçoit ce que le Sheet contient déjà.
 * Renvoie le nombre de cases changées.
 */
function synchroniserFiches() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  var feuille = classeur.getSheetByName('Projets');
  if (!feuille || feuille.getLastRow() < 2) return 0;
  var verrou = LockService.getDocumentLock();
  if (!verrou.tryLock(20000)) return 0;
  var changements = 0;
  try {
    var valeurs = feuille.getDataRange().getDisplayValues();
    var dossiers = sousDossier_(dossierRacine_(classeur), 'Projets').getFolders();
    while (dossiers.hasNext()) {
      var dossier = dossiers.next();
      var numero = (dossier.getName().match(/^P\d{3,}/) || [])[0];
      var fiche = numero && ficheResultat_(dossier);
      if (!fiche) continue;
      for (var i = 1; i < valeurs.length; i++) {
        if (valeurs[i][0] !== numero || !valeurs[i][1]) continue;
        // Une fiche illisible ne doit pas bloquer les autres.
        try { changements += alignerFiche_(feuille, i + 1, valeurs[i], fiche); } catch (e) { Logger.log(numero + ' : ' + e.message); }
        break;
      }
    }
  } finally {
    SpreadsheetApp.flush();
    verrou.releaseLock();
  }
  return changements;
}

/** La fiche résultat la plus récente du dossier, ou null. */
function ficheResultat_(dossier) {
  var fichiers = dossier.getFiles(), choisie = null;
  while (fichiers.hasNext()) {
    var f = fichiers.next();
    if (f.getMimeType() !== 'application/vnd.google-apps.document' || cleTexte_(f.getName()).indexOf('fiche resultat') === -1) continue;
    if (!choisie || f.getLastUpdated() > choisie.getLastUpdated()) choisie = f;
  }
  return choisie;
}

function alignerFiche_(feuille, ligne, valeurs, fiche) {
  var changements = 0, vues = {}, ficheModifiee = false;
  function place(colonne) { return COLONNES['Projets'].indexOf(colonne); }
  function ecrire(colonne, valeur) { feuille.getRange(ligne, place(colonne) + 1).setValues([[valeur]]); changements++; }
  if (valeurs[place('fiche résultat')] !== fiche.getUrl()) ecrire('fiche résultat', fiche.getUrl());
  var doc = DocumentApp.openById(fiche.getId());
  doc.getBody().getTables().forEach(function (tableau) {
    for (var r = 0; r < tableau.getNumRows(); r++) {
      var rangee = tableau.getRow(r);
      if (rangee.getNumCells() < 2) continue;
      var colonne = colonneDeFiche_(rangee.getCell(0).getText());
      if (!colonne || vues[colonne]) continue;
      vues[colonne] = true;
      var texte = rangee.getCell(1).getText().trim(), dansSheet = valeurs[place(colonne)] || '';
      if (/^(\[?(…|\.\.\.)\]?|a completer)?$/.test(cleTexte_(texte))) {
        if (dansSheet) { rangee.getCell(1).setText(dansSheet); ficheModifiee = true; changements++; }
        continue;
      }
      var valeur = choixReconnu_(colonne, texte);
      if (valeur !== null && valeur !== dansSheet) ecrire(colonne, valeur);
    }
  });
  if (ficheModifiee) doc.saveAndClose();
  return changements;
}

function colonneDeFiche_(intitule) {
  var x = cleTexte_(intitule);
  return Object.keys(FICHE_RESULTAT).filter(function (colonne) {
    return FICHE_RESULTAT[colonne].some(function (debut) { return x.indexOf(cleTexte_(debut)) === 0; });
  })[0];
}

/** « temps (time) » devient « temps ». Un choix inconnu renvoie null : le Sheet garde sa valeur. */
function choixReconnu_(colonne, texte) {
  var choix = CHOIX['Projets'][colonne];
  if (!choix) return texte;
  function net(t) { return cleTexte_(t).replace(/’/g, "'"); }
  var trouve = choix.filter(function (c) { return net(texte).indexOf(net(c)) === 0; })[0];
  return trouve === undefined ? null : trouve;
}

/** Écrit toutes les données, et la liste des fichiers de chaque projet, dans Copies/donnees.json. */
function exporter() {
  try { synchroniserFiches(); } catch (e) { Logger.log('Fiches résultat : ' + e.message); } // la copie passe avant tout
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
  importerSujets();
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
  function noter(cle, table) {
    vus[cle] = (vus[cle] || 0) + 1;
    tables[cle] = vus[cle] === 1 ? table : ''; // deux personnes possibles : on ne devine pas
  }
  lire_(classeur.getSheetByName('Participants')).forEach(function (p) {
    // « Camille D. » est aussi noté « Camille » : la personne n'écrira peut-être que son prénom.
    var nom = cleTexte_(p['prénom']), court = nom.replace(/ [a-z]\.?$/, ''), equipe = cleTexte_(p['équipe']);
    (court === nom ? [nom] : [nom, court]).forEach(function (n) { noter(n + '|' + equipe, p['table']); noter(n, p['table']); });
  });
  return tables;
}

/** La table d'une personne, qu'elle ait écrit « Camille », « Camille D. » ou son nom entier. Vide en cas de doute. */
function tableDe_(tables, prenom, equipe) {
  var nom = cleTexte_(prenom), mots = nom.split(' '), essais = [nom];
  if (mots.length > 1) essais.push(mots[0] + ' ' + mots[1].charAt(0) + '.', mots[0]);
  for (var i = 0; i < essais.length; i++) {
    var trouvee = tables[essais[i] + '|' + cleTexte_(equipe)] || tables[essais[i]];
    if (trouvee) return trouvee;
  }
  return '';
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
