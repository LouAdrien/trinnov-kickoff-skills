# Skills des ateliers IA du kickoff 2027

Six skills Claude pour préparer, animer et conclure les ateliers du 14 janvier 2027.

**Première version, à tester.** Les programmes ont été essayés sur des données fictives, pas encore avec de vrais comptes.

## Télécharger

| Skill | Pour qui | Fichier | À écrire dans Claude |
|---|---|---|---|
| **L'atelier** | **Participants** | [kickoff-atelier.zip](https://github.com/LouAdrien/trinnov-kickoff-skills/raw/main/telecharger/kickoff-atelier.zip) | « Hello » suffit. Sinon : « Aide-moi pour l'atelier du kickoff » |
| Animer la table | Animateurs | [kickoff-table.zip](https://github.com/LouAdrien/trinnov-kickoff-skills/raw/main/telecharger/kickoff-table.zip) | « J'anime la table 3 » |
| Préparer | Organisation | [kickoff-preparer.zip](https://github.com/LouAdrien/trinnov-kickoff-skills/raw/main/telecharger/kickoff-preparer.zip) | « Prépare le kickoff » |
| Irritants vers FigJam | Organisation | [kickoff-board.zip](https://github.com/LouAdrien/trinnov-kickoff-skills/raw/main/telecharger/kickoff-board.zip) | « Mets les irritants sur le board » |
| Récupérer | Organisation | [kickoff-recuperer.zip](https://github.com/LouAdrien/trinnov-kickoff-skills/raw/main/telecharger/kickoff-recuperer.zip) | « Récupère les données du kickoff » |
| Galerie | Organisation | [kickoff-galerie.zip](https://github.com/LouAdrien/trinnov-kickoff-skills/raw/main/telecharger/kickoff-galerie.zip) | « Fabrique la galerie » |

Vous participez à un atelier ? Vous n'avez besoin que de la première.

## Installer une skill

À faire une seule fois, sur un ordinateur.

**1. Téléchargez le fichier zip, sans l'ouvrir.**
Safari ouvre parfois les zips tout seul, et on se retrouve avec un dossier. Dans ce cas, faites un clic droit sur le dossier, puis **Compresser**.

**2. Autorisez Claude à utiliser les skills.**
Dans Claude, ouvrez **Settings > Capabilities** et activez **Code execution and file creation** (appelé **Create and edit files** dans la nouvelle présentation). Sur un compte d'entreprise, c'est parfois un administrateur qui doit le faire.

**3. Ajoutez le fichier.** Regardez ce que vous voyez dans le menu de gauche de Claude :

- **Plugins** : cliquez dessus, puis **Add > Upload plugin**, et choisissez le zip.
- **Customize** : cliquez dessus, puis **Skills > + > Create skill > Upload a skill**, et choisissez le zip.

**4. Vérifiez qu'elle est active.**
La skill apparaît dans votre liste, avec un interrupteur. Il doit être allumé.

**5. Reliez Google** (pour L'atelier, Animer la table, Préparer et Irritants vers FigJam).
Il faut **deux connecteurs** : Google Drive **et** Google Sheets. La marche à suivre est dans [l'aide de Claude](https://support.claude.com/en/articles/10166901-use-google-workspace-connectors). Sur un compte d'entreprise, un administrateur doit d'abord les autoriser.

**6. Essayez.**
Ouvrez une **nouvelle conversation** et écrivez la phrase du tableau. La skill demande ensuite le lien du Google Sheet : c'est normal, ce Google Sheet n'existe pas encore.

Les noms des menus sont ceux de Claude en anglais, relevés dans son aide le 28 décembre 2026. Ils peuvent changer.

### Si ça ne marche pas

| Ce que vous voyez | Quoi faire |
|---|---|
| Claude répond sans utiliser la skill | Écrivez « Utilise la skill kickoff-atelier », dans une nouvelle conversation |
| Pas de bouton pour ajouter un fichier | L'étape 2 n'est pas faite, ou votre administrateur a bloqué l'ajout de skills |
| Le fichier est refusé | Reprenez le zip d'origine. Il doit contenir un dossier du même nom que la skill |
| Claude ne trouve pas le Google Sheet | Vérifiez les deux connecteurs, et que votre compte Google a accès au fichier |

### Installer une nouvelle version

Supprimez l'ancienne (ouvrez la skill, **… > Delete**), puis ajoutez le nouveau zip.

## Installer pour toute l'équipe

Réservé à un administrateur Claude. Tout le monde reçoit la skill, déjà activée.

1. Ouvrir **Organization settings > Plugins & skills**, puis **Add > Upload a skill**.
2. Choisir le zip. **La mise à disposition est immédiate** : tester d'abord sur un seul compte.
3. Pour le jour J, prendre les zips de `dist/`, qui connaissent déjà le Google Sheet, le dossier Drive, le formulaire et la galerie (voir plus bas).

Chacun doit quand même relier son compte Google (étape 5).

### Pour qu'un simple « hello » suffise

La skill est écrite pour démarrer dès le premier message. Mais Claude choisit lui-même quand ouvrir une skill, et un message d'un seul mot peut ne pas suffire. Le plus sûr, pour le jour J, est un **projet Claude partagé** « Atelier kickoff », avec ces instructions :

```text
Ce projet sert aux ateliers IA du kickoff Trinnov. Dès le premier message, quel qu'il soit (même « hello »), utilise la skill kickoff-atelier : accueille, demande où en est le binôme et guide-le jusqu'au résultat.
```

Les participants ouvrent le lien du projet et disent bonjour. Un projet peut être [partagé avec toute l'organisation](https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects), si l'administrateur l'autorise. **À essayer avant le 14** sur un compte Trinnov.

## Récupérer et Galerie : sur un ordinateur précis

Ces deux skills lisent des fichiers de l'ordinateur. Elles marchent dans **Claude Code** ou **Cowork**, pas dans une conversation classique. Il faut aussi :

- les installer **toutes les deux** ;
- Google Drive pour ordinateur, relié au compte qui voit le dossier du kickoff ;
- Python 3 et Google Chrome.

## Ajouter les liens et modifier une skill

Pour la personne qui gère ce dépôt :

1. Copier `config.exemple.json` en `config.json` et remplir les liens : Google Sheet central, dossier Drive, formulaire, galerie. Celui du board FigJam y est déjà.
2. Lancer `python3 scripts/construire.py`. Les zips avec ces liens arrivent dans `dist/`.
3. Après une modification dans `skills/`, lancer aussi `python3 scripts/construire.py --public`, pour refaire les zips de `telecharger/`.

La règle d'écriture dans le Google Sheet, commune à trois skills, est dans [partage/ajouter-une-ligne.md](partage/ajouter-une-ligne.md). [kickoff-toutes-les-skills.zip](https://github.com/LouAdrien/trinnov-kickoff-skills/raw/main/telecharger/kickoff-toutes-les-skills.zip) réunit les six dans un seul plugin : il passe seulement par **Plugins > Add > Upload plugin**.

**Ce dépôt est public.** N'y mettez ni nom de participant, ni réponse au formulaire, ni clé d'accès, ni lien vers le Google Sheet ou le dossier Drive. `config.json` et `dist/` restent sur votre ordinateur.

## En savoir plus

- [TESTS.md](TESTS.md) : les outils reliés et une petite procédure de test par skill
- [La spec des ateliers](https://app.notion.com/p/442013577ca68181aaccdadd753edacb) (accès réservé)
