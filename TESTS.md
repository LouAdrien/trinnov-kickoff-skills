# Skills : liens avec les outils et tests

Une première version des six skills est écrite. Les programmes ont été essayés sur des données fictives. **Rien n'a encore été essayé avec un vrai compte Google ou Tally de Trinnov** : c'est l'objet des tests ci-dessous.

La constitution des tables et des groupes est déjà faite. Les skills partent de cette liste.

## Vue d'ensemble

| Skill | Pour qui | Outils reliés | Durée du test |
|---|---|---|---|
| 1. `kickoff-preparer` | Organisation | Google Drive, Google Sheets, Apps Script, Tally, Figma | 40 min |
| 2. `kickoff-board` | Organisation | Google Sheets, Figma | 15 min |
| 3. `kickoff-recuperer` | Organisation | Aucun connecteur : dossier Drive de l'ordinateur | 5 min |
| 4. `kickoff-galerie` | Organisation | Aucun connecteur : Chrome et dossier Drive de l'ordinateur | 10 min |
| 5. `kickoff-table` | Animateur | Google Sheets, Google Drive (facultatif) | 10 min |
| 6. `kickoff-atelier` | Participant | Google Sheets, Google Drive | 25 min |

« Connecteur » : l'autorisation que chacun donne dans Claude pour lire et écrire dans un autre outil (techniquement, un MCP).

## Avant de tester

- Un dossier Google Drive « TEST kickoff », avec des données inventées seulement.
- Les connecteurs **Google Drive** et **Google Sheets**. Ce sont deux connecteurs séparés. Sur l'offre Claude de Trinnov, un administrateur doit les autoriser.
- Un compte Figma avec un siège complet (« Full »). L'offre gratuite s'arrête à 20 appels par mois.
- Pour les skills 3 et 4 : un ordinateur avec Google Drive pour ordinateur, Python 3 et Google Chrome.
- La skill à tester, installée dans Claude : voir [Installer une skill](README.md#installer-une-skill).

## 1. Préparer (`kickoff-preparer`)

**Ce qu'elle fait :** le Google Sheet central, les dossiers, les formulaires, les zones du board et les liens des autres skills.

| Outil | Ce qu'elle y fait | Comment |
|---|---|---|
| Google Drive | Lit la liste des tables, crée deux Google Sheets | Connecteur |
| Google Sheets | Remplit la liste des participants | Connecteur |
| Apps Script | Crée les onglets, les numéros et les dossiers. Puis, toutes les 10 minutes, importe les réponses, reprend les corrections des fiches résultat et copie les données | Script Google collé une fois à la main, sans IA |
| Tally | Crée les trois formulaires, les publie après accord | Connecteur. Le lien entre Tally et Google Sheets se fait à la main dans Tally |
| Figma | Prépare une zone par table | Connecteur, siège complet |

**Test :**
1. Écrire « Prépare le kickoff, en mode test » et donner deux tables inventées.
2. Coller le script dans le Google Sheet, puis lancer `installer`.
3. Envoyer une réponse fictive au formulaire, puis menu **Kickoff > Importer les réponses maintenant**.

**Réussi si :** les quatre onglets existent, la réponse arrive avec le numéro S001 et la bonne table, et `Copies/donnees.json` date de moins de 15 minutes.

**Déjà vérifié :** le script sur un faux Google Sheet, les zones du board sur deux tables fictives. **Reste :** le vrai Google Sheet, Tally.

## 2. Remplir le board (`kickoff-board`)

**Ce qu'elle fait :** pose les irritants numérotés dans la zone de chaque table, puis relit les ajouts et les votes après la séance.

| Outil | Ce qu'elle y fait | Comment |
|---|---|---|
| Google Sheets | Lit les sujets, puis écrit les votes et les ajouts | Connecteur |
| Figma | Un appel pour poser, un appel pour relire | Connecteur, siège complet |

**Test, sur une copie du board :**
1. Mettre 12 sujets inventés pour la table 1, puis écrire « Mets les irritants sur le board ».
2. Demander la même chose une seconde fois.
3. Ajouter un sujet à la main, poser deux tampons de vote, puis écrire « Relis le board ».

**Réussi si :** 11 sujets sont posés et le 12e est signalé, la seconde demande n'ajoute rien, l'ajout et les deux votes sont retrouvés.

**Déjà vérifié :** la pose sur le vrai board. **Reste :** la relecture et les votes, essayés seulement en simulation.

## 3. Récupérer (`kickoff-recuperer`)

**Ce qu'elle fait :** une copie datée des projets et des captures, et la liste de ce qui manque, table par table.

| Outil | Ce qu'elle y fait | Comment |
|---|---|---|
| Google Drive | Lit la copie des données et les captures. Ne modifie rien | Dossier Drive de l'ordinateur, sans connecteur |
| Excel | Secours, si la copie automatique manque | Export du Google Sheet en .xlsx |

**Test :**
1. Depuis le dossier du dépôt, fabriquer les faux projets : `python3 skills/kickoff-galerie/scripts/faux_projets.py essai`
2. Lancer la copie : `python3 skills/kickoff-recuperer/scripts/recuperer.py essai/donnees.json --projets essai/Projets --sortie essai/copies`
3. Ouvrir `rapport.md` dans le dossier créé.

**Réussi si :** le rapport signale la table 9 sans projet, l'image illisible (P014), l'adresse mail (P012) et les doublons (P025, P026).

**Déjà vérifié :** tout ce test. **Reste :** le vrai dossier Drive, et le délai avant qu'une capture arrive sur l'ordinateur.

## 4. Galerie et chiffres (`kickoff-galerie`)

**Ce qu'elle fait :** la page à projeter, son PDF et son QR code, refaits toutes les 10 minutes.

| Outil | Ce qu'elle y fait | Comment |
|---|---|---|
| Google Chrome | Fabrique le PDF | Sur l'ordinateur |
| Google Drive | Dépose la page et le PDF, toujours au même endroit | Dossier Drive de l'ordinateur, sans connecteur |

**Test :**
1. Après le test 3, lancer : `python3 skills/kickoff-galerie/scripts/boucle.py essai/donnees.json --projets essai/Projets --travail essai/travail --pdf --lien "<lien du PDF dans Drive>" --une-fois`
2. **Couper le wifi**, ouvrir `essai/travail/galerie/galerie.html`, cliquer sur un projet et passer au suivant avec les flèches.
3. Rallumer le wifi et scanner le QR code avec un autre téléphone.

**Réussi si :** les projets s'affichent, même incomplets, le PDF s'ouvre, et le lien Drive ne change pas après une nouvelle version.

**Déjà vérifié :** la page, le PDF et la lecture du QR code, avec 24 projets fictifs et des cas difficiles. **Reste :** le lien Drive qui ne change pas, et le vrai vidéoprojecteur.

## 5. Animer la table (`kickoff-table`)

**Ce qu'elle fait :** aide à choisir trois sujets et trois binômes, dit où en est la table et note un coup de cœur.

| Outil | Ce qu'elle y fait | Comment |
|---|---|---|
| Google Sheets | Lit les participants, les sujets et les projets. Écrit les votes, les sujets choisis et le coup de cœur | Connecteur |
| Google Drive | Regarde si la capture est là | Connecteur, facultatif |

**Test, avec huit personnes et huit sujets inventés :**
1. Écrire « J'anime la table 1 », puis dicter les votes.
2. Écrire « Où en est ma table ? ».
3. Demander par qui commencer, avec un projet vert, un orange et un rouge.

**Réussi si :** trois sujets et trois binômes sont proposés avec une raison, rien n'est écrit avant l'accord, et le projet rouge passe en premier.

**Reste :** tout ce test, avec le vrai Google Sheet.

## 6. L'atelier (`kickoff-atelier`)

**Ce qu'elle fait :** suit un binôme toute la journée : fiche sujet, construction, test, résultat, remontées.

| Outil | Ce qu'elle y fait | Comment |
|---|---|---|
| Google Sheets | Crée **la ligne du projet**, y recopie le résultat pour la galerie, ajoute les remontées | Connecteur |
| Google Drive | Crée le dossier du projet, la **fiche sujet** et la **fiche résultat** (deux Google Docs) | Connecteur |
| Lovable | Rien : l'app s'ouvre à part, si elle est retenue | Compte à prévoir |

**La capture :** la skill donne le lien du dossier et le binôme y glisse son fichier. Claude peut envoyer lui-même une petite image, mais c'est lent.

**Test, sur un compte Claude neuf :**
1. Écrire « Aide-moi pour l'atelier du kickoff » et aller jusqu'au numéro de projet.
2. Ouvrir une **nouvelle conversation**, donner le numéro et remplir le résultat.
3. Corriger le gain **dans la fiche résultat** (Google Doc), puis utiliser le menu **Kickoff > Copier les données maintenant** dans le Google Sheet.
4. Glisser une image, une vidéo et un son dans le dossier.
5. Refaire le début **en anglais**.
6. Refaire le début **sans Google**, pour voir le secours.
7. Démarrer à **trois personnes au même moment**.

**Réussi si :** chaque projet a sa ligne, son dossier et ses deux fiches, la correction arrive dans le Google Sheet, les trois numéros sont différents, et le secours donne un texte à coller. Noter aussi combien de fois Claude demande une autorisation.

**Reste :** tout ce test. La règle qui évite de perdre une ligne a été simulée avec 24 binômes : quand un enregistrement échoue, le binôme le sait toujours.

## Le test complet du 8 janvier

Avec trois binômes, en 45 minutes : un formulaire rempli, les sujets sur le board, un vote, trois fiches, trois résultats, une copie, puis la galerie projetée wifi coupé. Noter ce qui bloque et le temps de chaque étape.

## Tests automatiques

Pour qui modifie les skills :

```bash
node --test tests/*.mjs && python3 -m unittest discover tests
```
