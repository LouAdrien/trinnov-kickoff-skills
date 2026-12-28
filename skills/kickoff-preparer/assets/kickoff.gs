/**
 * Kickoff 2027 : script du Google Sheet central.
 *
 * À coller une seule fois dans le Sheet : Extensions > Apps Script, puis exécuter « installer ».
 * Il crée les onglets, les listes de choix, les numéros automatiques et les dossiers Drive.
 *
 * Toutes les minutes, il traite les demandes d'enregistrement déposées par Claude dans « Demandes ».
 * C'est le seul à ajouter des lignes, une exécution à la fois : deux binômes ne peuvent pas s'effacer.
 *
 * Ensuite, toutes les 10 minutes, il range les réponses Tally dans « Sujets »,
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
    .addItem('Traiter les demandes maintenant', 'traiterDemandes')
    .addItem('Importer les réponses maintenant', 'importerSujets')
    .addItem('Copier les données maintenant', 'exporter')
    .addToUi();
}

function installer() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(COLONNES).forEach(function (nom) { installerOnglet_(classeur, nom); });
  var racine = dossierRacine_(classeur);
  var dossiers = {};
  ['Projets', 'Copies', 'Galerie', 'Demandes'].forEach(function (nom) { dossiers[nom] = sousDossier_(racine, nom); });
  installerDeclencheur_('toutesLesDixMinutes', REGLAGES.MINUTES);
  installerDeclencheur_('traiterDemandes', 1);
  // Les skills lisent ce fichier dans Drive pour trouver le Sheet et les dossiers.
  var config = {
    sheet_id: classeur.getId(),
    sheet_url: classeur.getUrl(),
    dossier_kickoff_url: racine.getUrl(),
    dossier_projets_id: dossiers.Projets.getId(),
    dossier_projets_url: dossiers.Projets.getUrl(),
    dossier_demandes_id: dossiers.Demandes.getId()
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
    ajouterLignes_(cible, 'Sujets', ajouts);
    return ajouts.length;
  } finally {
    SpreadsheetApp.flush(); // tout est écrit avant de laisser passer le suivant
    verrou.releaseLock();
  }
}

/**
 * Le guichet. Claude dépose une demande, un fichier par demande, dans le dossier « Demandes » : deux dépôts
 * au même instant ne se gênent pas. Ici, le verrou ne laisse passer qu'une exécution à la fois.
 * Une clé déjà inscrite n'est jamais ajoutée une seconde fois : on peut rejouer une demande sans risque.
 * Renvoie le nombre de lignes ajoutées.
 */
function traiterDemandes() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  var dossier = sousDossier_(dossierRacine_(classeur), 'Demandes');
  var memoire = PropertiesService.getDocumentProperties();
  function enAttente() {
    var traitees = memoire.getProperties(), liste = [], fichiers = dossier.getFiles();
    while (fichiers.hasNext()) {
      var f = fichiers.next();
      if (!traitees['demande ' + f.getId()] && f.getName().indexOf('REFUS') !== 0) liste.push(f);
    }
    return liste;
  }
  if (!enAttente().length) return 0;
  var verrou = LockService.getDocumentLock();
  if (!verrou.tryLock(20000)) return 0; // une autre exécution écrit : ces demandes passeront dans une minute
  var ajouts = 0;
  try {
    // On relit la liste maintenant : l'exécution précédente a pu traiter les mêmes demandes.
    enAttente().sort(function (a, b) { return a.getDateCreated() - b.getDateCreated(); }).forEach(function (fichier) {
      try {
        ajouts += inscrire_(classeur, lireDemande_(fichier));
      } catch (e) {
        // Google n'a pas répondu : on réessaie dans une minute. Demande mal écrite : on dit pourquoi.
        if (!e.refus) { Logger.log(fichier.getName() + ' : ' + e.message); return; }
        dossier.createFile('REFUS - ' + fichier.getName() + '.txt', e.message, 'text/plain');
      }
      SpreadsheetApp.flush(); // la ligne est écrite avant de cocher la demande
      memoire.setProperty('demande ' + fichier.getId(), 'oui');
    });
  } finally {
    SpreadsheetApp.flush();
    verrou.releaseLock();
  }
  return ajouts;
}

function lireDemande_(fichier) {
  var texte = fichier.getMimeType() === 'application/vnd.google-apps.document'
    ? DocumentApp.openById(fichier.getId()).getBody().getText() : fichier.getBlob().getDataAsString('UTF-8');
  var demande;
  try { demande = JSON.parse(texte.replace(/^\uFEFF/, '').trim()); } catch (e) { refuser_('Le contenu n’est pas du JSON valide.'); }
  if (!demande || ['Projets', 'Sujets', 'Remontées'].indexOf(demande.onglet) === -1) refuser_('« onglet » doit valoir Projets, Sujets ou Remontées.');
  if (!Array.isArray(demande.lignes) || !demande.lignes.length) refuser_('« lignes » doit contenir au moins une ligne.');
  demande.lignes = demande.lignes.map(function (ligne) {
    var propre = {};
    Object.keys(ligne || {}).forEach(function (nom) { propre[cleTexte_(nom)] = String(ligne[nom] == null ? '' : ligne[nom]).trim(); });
    if (!propre[cleTexte_('clé')]) refuser_('Chaque ligne doit avoir une « clé ».');
    return propre;
  });
  return demande;
}

function refuser_(raison) { var e = new Error(raison); e.refus = true; throw e; }

/** À appeler seulement avec le verrou. */
function inscrire_(classeur, demande) {
  var nom = demande.onglet, feuille = classeur.getSheetByName(nom);
  var reservees = ['numéro', 'dossier', 'coup de cœur']; // remplies par le script ou par l'animateur
  var connues = {};
  lire_(feuille).forEach(function (l) { connues[l['clé']] = true; });
  var ajouts = [];
  demande.lignes.forEach(function (ligne) {
    var cle = ligne[cleTexte_('clé')];
    if (connues[cle]) return;
    connues[cle] = true;
    ajouts.push(COLONNES[nom].map(function (colonne) {
      return reservees.indexOf(colonne) !== -1 ? '' : ligne[cleTexte_(colonne)] || '';
    }));
  });
  ajouterLignes_(feuille, nom, ajouts);
  if (nom === 'Projets') creerDossiers_(classeur, feuille, demande.lignes.map(function (l) { return l[cleTexte_('clé')]; }));
  return ajouts.length;
}

/** Une seule écriture, numéro compris : une ligne ne peut pas rester sans numéro. À appeler avec le verrou. */
function ajouterLignes_(feuille, nom, lignes) {
  if (!lignes.length) return;
  if (PREFIXES[nom]) lignes.forEach(function (l) { l[0] = '=ROW()-1'; });
  feuille.getRange(feuille.getLastRow() + 1, 1, lignes.length, COLONNES[nom].length).setValues(lignes);
}

/** Crée le dossier Drive des projets demandés, s'il manque, et écrit son lien. */
function creerDossiers_(classeur, feuille, cles) {
  var projets = sousDossier_(dossierRacine_(classeur), 'Projets');
  var place = COLONNES['Projets'].indexOf('dossier'), valeurs = feuille.getDataRange().getDisplayValues();
  for (var i = 1; i < valeurs.length; i++) {
    if (cles.indexOf(valeurs[i][1]) === -1 || valeurs[i][place]) continue;
    var numero = PREFIXES['Projets'] + ('00' + i).slice(-Math.max(3, String(i).length));
    var titre = valeurs[i][COLONNES['Projets'].indexOf('titre')].replace(/[\/\\\s]+/g, ' ').slice(0, 60).trim();
    var existant = null, dossiers = projets.getFolders();
    while (dossiers.hasNext()) { var d = dossiers.next(); if (d.getName().split(' ')[0] === numero) existant = d; }
    var dossier = existant || projets.createFolder(numero + ' - ' + (titre || 'sans titre'));
    feuille.getRange(i + 1, place + 1).setValues([[dossier.getUrl()]]);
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
  // Un autre verrou que celui des ajouts : la lecture des fiches est longue et ne change que des lignes existantes.
  var verrou = LockService.getScriptLock();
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
  if (new Date() < new Date(REGLAGES.FIN_IMPORT)) importerSujets();
  exporter();
}

function installerDeclencheur_(fonction, minutes) {
  var existe = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === fonction; });
  if (!existe) ScriptApp.newTrigger(fonction).timeBased().everyMinutes(minutes).create();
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
