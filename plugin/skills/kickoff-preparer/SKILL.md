---
name: kickoff-preparer
description: "Prépare tout ce qu'il faut avant les ateliers IA du kickoff Trinnov : le Google Sheet central avec ses numéros automatiques, les dossiers Drive, les formulaires Tally, les zones de table du board FigJam et la configuration des autres skills. À utiliser par l'équipe d'organisation quand elle demande de préparer, installer, réparer ou vérifier le kickoff, le Sheet central, le formulaire ou le board."
---

# Préparer le kickoff

Tu aides une personne de l'organisation, pas forcément technique. Avance étape par étape, dis ce que tu fais en une phrase, et vérifie chaque étape avant la suivante. Si une étape est déjà faite, constate-le et passe.

Les groupes et les tables **existent déjà**. Ne les recompose pas : signale seulement ce qui coince.

## Avant de commencer

Demande ce qui manque, en une seule fois :
- la liste des tables (lien, fichier ou texte collé) : prénom, équipe, table, rôle, langue ;
- le dossier Google Drive du kickoff, de préférence dans un **Drive partagé** Trinnov ;
- le lien du board FigJam.

Vérifie ensuite les outils disponibles : Google Drive, Google Sheets, Tally, Figma. S'il en manque un, dis lequel et ce qu'il permet, puis continue avec les étapes qui n'en dépendent pas.

## 1. La liste des tables

Mets la liste au format `prénom, équipe, table, rôle, langue`. Rôle : `participant`, `appui R&D` ou `animateur`. Langue : `français`, `anglais` ou `français et anglais`. Si deux personnes ont le même prénom, ajoute l'initiale du nom, comme « Camille D. ». Montre un résumé par table et signale : table sans animateur, sans appui R&D, de plus de 8 personnes, personne en double ou sans table. Fais confirmer avant d'écrire.

Ne garde que ces cinq informations : ni mail, ni téléphone, ni évaluation d'une personne.

## 2. Le Google Sheet central

1. Crée un Google Sheet vide « Kickoff 2027 : projets » dans le dossier du kickoff (Drive, `create_file`), ou utilise celui qu'on te donne.
2. Crée de la même façon un second Sheet, **privé**, « Kickoff 2027 : réponses Tally ». Il ne doit pas être partagé avec les participants.
3. Prépare le script `assets/kickoff.gs` : remplis `REPONSES_ID` avec l'identifiant du Sheet privé, et `DOSSIER_ID` si le Sheet n'est pas dans le bon dossier. Donne le script complet, prêt à coller.
4. La personne ouvre le Sheet central, puis **Extensions > Apps Script**, remplace le contenu par le script, enregistre, choisit `installer` et clique sur **Exécuter**. Google lui demande une autorisation (Sheets, Drive et Docs, pour reprendre les corrections des fiches résultat) : c'est à elle de l'accepter.
5. Vérifie : les onglets `Participants`, `Sujets`, `Projets`, `Remontées`, `Nouveaux projets` et `Nouveaux sujets` existent, et le dossier contient `Projets`, `Copies`, `Galerie` et `config-kickoff.json`. Ajoute un projet d'essai selon `references/ajouter-une-ligne.md` : P001 doit apparaître dans `Projets` en quelques secondes. Supprime ensuite cette ligne dans `Nouveaux projets`. C'est permis seulement ici, tant qu'il n'y a aucun vrai projet.
6. Remplis `Participants` à partir de l'étape 1 (Google Sheets, `update_values`), puis relis l'onglet.

**À rappeler à l'équipe :** on ajoute en haut de `Nouveaux projets` et `Nouveaux sujets`, et une formule donne le numéro. On corrige et on complète dans `Projets` et `Sujets`. On ne trie jamais et on ne supprime jamais de ligne, dans aucun de ces quatre onglets : tous les numéros changeraient. Pour chercher : un filtre.

Le partage du dossier est fait par la personne elle-même : les participants en modification, limité à Trinnov.

## 3. Les formulaires Tally

Lis `references/formulaires.md` : questions exactes, dans l'ordre. Les titres des questions servent au rangement automatique : ne les reformule pas.

1. Crée le formulaire « avant » dans Tally **sans le publier**, puis donne le lien de modification.
2. Après accord explicite, publie-le et donne le lien public.
3. Connecter Tally à Google Sheets se fait à la main dans Tally : **Integrations > Google Sheets > connecter un Sheet existant**, en choisissant le Sheet privé et son premier onglet.
4. Envoie une réponse fictive, attends dix minutes (ou menu **Kickoff > Importer les réponses maintenant**), puis vérifie qu'elle arrive dans `Sujets` avec un numéro et la bonne table.
5. Prépare les formulaires « après » et « à 30 jours » de la même façon.

## 4. Le board FigJam

Il faut un compte Figma avec un **siège « Full » payant** : l'offre gratuite s'arrête à 20 appels par mois, ce qui ne suffit pas.

1. Charge les consignes Figma demandées par l'outil (`figma-use`, `figma-use-figjam`).
2. Prends `scripts/remplir-tables.js`, remplace la valeur entre `/*DONNEES*/` et `/*FIN*/` par les tables de l'étape 1, puis exécute-le avec `use_figma` sur le board.
3. Lis le bilan renvoyé et dis ce qui est signalé. Fais une capture d'une zone et regarde-la.
4. Donne le lien direct de chaque table : lien du board suivi de `?node-id=…`.

Le script peut être relancé : il met à jour les zones et crée celles qui manquent, sans toucher aux sujets.

## 5. La configuration des autres skills

Le script écrit `config-kickoff.json` dans le dossier du kickoff. Les skills le trouvent seules, si la personne a accès au dossier : partage-le à des personnes ou à un groupe, pas seulement par lien.

Pour plus de sûreté le jour J, mets aussi les liens dans le plugin :
1. Reprends `config-kickoff.json` et ajoute `board_url`, `formulaire_url` et `galerie_url`.
2. Si tu as accès au dépôt `trinnov-kickoff-skills` : écris le résultat dans `config.json` à la racine, puis lance `python3 scripts/construire.py`. Le plugin à installer est `dist/kickoff-toutes-les-skills.zip`.
3. Sinon, donne le contenu de `config.json` à la personne qui fabrique le plugin.

## 6. Le contrôle final

Montre une liste courte, avec ✅ ou ❌ pour chaque ligne vérifiée **par toi** : onglets et colonnes, numéro automatique, réponse fictive arrivée, dossiers, copie `Copies/donnees.json` de moins de 15 minutes, zones du board, liens des tables, skills configurées. Ce que tu n'as pas pu vérifier s'écrit « à vérifier », jamais ✅.

## Règles
- Publier un formulaire, partager un dossier ou supprimer quelque chose : seulement après un accord clair.
- N'efface jamais de données. Pour un nouvel essai, travaille sur une copie du Sheet.
