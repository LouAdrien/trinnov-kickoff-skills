# Skills : liens avec les outils et tests

Une première version des six skills est écrite. Les programmes ont été essayés sur des données fictives. Le vrai Google Sheet et ses dossiers ont été créés le 28 décembre 2026 avec un compte Trinnov : les formules sont acceptées par Google Sheets en français, et la configuration est lue depuis Drive. **Aucune ligne n'y a encore été ajoutée, et Tally et le script Google n'ont pas été essayés** : c'est l'objet des tests ci-dessous.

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

- Un dossier Google Drive « TEST kickoff », séparé du vrai dossier, avec une **copie** du Google Sheet et des données inventées seulement. Ne pas faire d'essai dans le vrai fichier.
- Les connecteurs **Google Drive** et **Google Sheets**. Ce sont deux connecteurs séparés. Sur l'offre Claude de Trinnov, un administrateur doit les autoriser.
- Un compte Figma avec un siège complet (« Full »). L'offre gratuite s'arrête à 20 appels par mois.
- Pour les skills 3 et 4 : un ordinateur avec Google Drive pour ordinateur, Python 3 et Google Chrome.
- Le plugin installé dans Claude : voir [Installer le plugin](README.md#installer-le-plugin).

## 1. Préparer (`kickoff-preparer`)

**Ce qu'elle fait :** le Google Sheet central, les dossiers, les formulaires, les zones du board et les liens des autres skills.

| Outil | Ce qu'elle y fait | Comment |
|---|---|---|
| Google Drive | Lit la liste des tables, crée deux Google Sheets | Connecteur |
| Google Sheets | Remplit la liste des participants, ajoute un projet d'essai | Connecteur |
| Apps Script | Crée les onglets, les dossiers et les formules qui donnent les numéros. Toutes les 10 minutes, importe les réponses, reprend les corrections des fiches résultat et copie les données | Script Google collé une fois à la main, sans IA |
| Tally | Crée les trois formulaires, les publie après accord | Connecteur. Le lien entre Tally et Google Sheets se fait à la main dans Tally |
| Figma | Prépare une zone par table | Connecteur, siège complet |

**Test :**
1. Écrire « Prépare le kickoff, en mode test » et donner deux tables inventées.
2. Coller le script dans le Google Sheet, puis lancer `installer`.
3. Envoyer une réponse fictive au formulaire, puis menu **Kickoff > Importer les réponses maintenant**.
4. Demander à Claude d'ajouter un projet d'essai.

**Réussi si :** les six onglets existent, la réponse arrive avec le numéro S001 et la bonne table, le projet apparaît en P001 en quelques secondes, et `Copies/donnees.json` date de moins de 15 minutes.

**Déjà vérifié :** le script sur un faux Google Sheet, les formules acceptées dans un vrai Google Sheet en français, les zones du board sur deux tables fictives. **Reste :** un ajout réel, plusieurs ajouts en même temps, le script sur un compte Trinnov, et Tally.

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

**Ce qu'elle fait :** c'est l'animateur personnel de chaque binôme, du premier « hello » au merci de fin de journée. Une seule conversation, une question à la fois, et toujours la prochaine étape.

| Moment | Ce qu'elle fait |
|---|---|
| Premier message, même « hello » | Accueille, explique son rôle, demande où en est le binôme |
| 11 h 55, fiche sujet | Pose six questions, accepte un sujet ambitieux sans le réduire, vérifie que les données sont là et autorisées. Sinon, trouve un plan B |
| Enregistrement | Ajoute la ligne, relit le numéro (P007), crée le dossier et la fiche, vérifie seule, puis annonce le numéro |
| 13 h 45, regard d'un autre binôme | Guide les quatre questions, corrige la fiche, aide à choisir quoi construire |
| 13 h 55, construction | Construit avec eux, fait essayer tout de suite, change de méthode quand ça bloque |
| 14 h 30, point rapide | Note la couleur du binôme, puis fait essayer un second cas réel |
| 14 h 55, test | Rappelle le déroulé, note un point fort, un problème, une correction |
| 15 h 10, résultat | Propose une fiche résultat déjà remplie, la fait corriger, l'enregistre, donne le lien du dossier pour la capture |
| 15 h 20, retour de la table | Note ce qu'il faudrait pour l'utiliser en vrai |
| À tout moment | Reprend le fil si le message est flou, encourage, propose le prochain geste, note une astuce ou un accès manquant |

| Outil | Ce qu'elle y fait | Comment |
|---|---|---|
| Google Sheets | **Ajoute la ligne du projet en un seul appel**, relit son numéro, y recopie le résultat pour la galerie | Connecteur |
| Google Drive | Crée le dossier du projet, la **fiche sujet** et la **fiche résultat** (deux Google Docs) | Connecteur |
| Formule du Google Sheet | Donne le numéro selon l'ordre d'arrivée | Sans IA et sans attente |
| Lovable | Rien : l'app s'ouvre à part, si elle est retenue | Compte à prévoir |
| App locale | Installe Node s'il manque, copie un modèle d'app déjà essayé et le lance. Postgres est intégré | Onglet Code de Claude Desktop, internet |

**La capture :** la skill donne le lien du dossier du projet et le binôme y glisse son image, sa vidéo ou son fichier audio.

**Test, sur un compte Claude neuf :**
1. Écrire seulement « **hello** ». La skill doit accueillir, proposer son aide et demander où on en est. Aller ensuite jusqu'au numéro de projet.
2. Donner un sujet très ambitieux, comme « Formaliser toute notre façon de développer ». Elle doit se lancer dessus, sans dire qu'il est trop gros ni proposer un morceau.
3. Envoyer un message flou, comme « on est un peu perdus ». Elle doit reprendre le fil et proposer une étape.
4. Ouvrir une **nouvelle conversation**, donner le numéro et remplir le résultat.
5. Corriger le gain **dans la fiche résultat** (Google Doc), puis utiliser le menu **Kickoff > Copier les données maintenant** dans le Google Sheet.
6. Glisser une image, une vidéo et un son dans le dossier.
7. Refaire le début **en anglais**.
8. Refaire le début **sans Google**, pour voir le secours.
9. Dans l'onglet **Code** de Claude Desktop, avec un dossier vide, demander une **app locale**. Elle doit s'ouvrir, garder une ligne ajoutée après un redémarrage, et ne demander ni Docker ni Postgres. À faire surtout sur un ordinateur **sans Node**, et sur **Windows** : elle doit installer Node après un simple accord, sans mot de passe administrateur.
10. Démarrer à **trois personnes au même moment**. Puis demander à Claude vingt ajouts d'affilée, depuis deux conversations à la fois.

**Réussi si :** « hello » suffit à démarrer (Claude choisit seul d'ouvrir une skill, rien ne l'y oblige : sinon, noter l'échec et écrire « Utilise la skill kickoff-atelier »), la skill ne demande jamais de vérifier l'enregistrement, chaque projet a sa ligne, son dossier et ses deux fiches, la correction arrive dans le Google Sheet, tous les numéros sont différents et aucune ligne ne manque, et le secours donne un texte à coller. Noter aussi combien de fois Claude demande une autorisation.

**Déjà vérifié :** l'appel exact donné à Claude et les vraies formules, sur un faux Google Sheet : 24 projets, 24 sujets et 24 remontées ajoutés dans un ordre au hasard. Aucune ligne perdue, aucun numéro en double, et un numéro donné ne change plus. **Reste :** tout ce test avec de vrais comptes. Google applique ensemble les étapes d'un même appel, mais ne promet rien de précis quand beaucoup de personnes écrivent en même temps.

## Le test complet du 8 janvier

Avec trois binômes, en 45 minutes : un formulaire rempli, les sujets sur le board, un vote, trois fiches, trois résultats, une copie, puis la galerie projetée wifi coupé. Noter ce qui bloque et le temps de chaque étape.

## Tests automatiques

Pour qui modifie les skills :

```bash
node --test tests/*.mjs && python3 -m unittest discover tests
```
