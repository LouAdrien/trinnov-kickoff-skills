# Skills des ateliers IA du kickoff 2027

Un plugin Claude avec six skills, pour préparer, animer et conclure les ateliers du 14 janvier 2027.

**Première version, à tester.** Les programmes ont été essayés sur des données fictives, pas encore avec de vrais comptes.

## Installer le plugin

Une seule installation donne les six skills. À faire une fois, sur un ordinateur. Choisissez **une** des deux façons.

### Façon 1 : avec le fichier ZIP

1. Téléchargez [kickoff-toutes-les-skills.zip](https://github.com/LouAdrien/trinnov-kickoff-skills/raw/main/telecharger/kickoff-toutes-les-skills.zip), sans l'ouvrir.
2. Dans Claude, ouvrez **Customize > Plugins**.
3. Cliquez sur **Add > Upload plugin**, choisissez le fichier, puis **Upload**.

Safari ouvre parfois les zips tout seul, et on se retrouve avec un dossier. Dans ce cas, clic droit sur le dossier, puis **Compresser**.

### Façon 2 : depuis ce dépôt GitHub

Pratique pour recevoir les nouvelles versions sans rien télécharger.

1. Dans Claude, ouvrez **Customize > Plugins**.
2. Cliquez sur **Add > Add marketplace**, puis **Add from a repository**.
3. Écrivez `LouAdrien/trinnov-kickoff-skills` et validez.
4. Choisissez **kickoff-trinnov**, puis **Add**.

Dans Claude Code, les mêmes étapes en deux commandes :

```bash
claude plugin marketplace add LouAdrien/trinnov-kickoff-skills
```

```bash
claude plugin install kickoff-trinnov@trinnov-kickoff
```

### Ensuite, dans les deux cas

1. **Autorisez Claude à utiliser les skills :** dans **Settings > Capabilities**, activez **Code execution and file creation**. Sur un compte d'entreprise, c'est parfois un administrateur qui doit le faire.
2. **Reliez Google :** il faut **deux connecteurs**, Google Drive **et** Google Sheets. La marche à suivre est dans [l'aide de Claude](https://support.claude.com/en/articles/10166901-use-google-workspace-connectors). Sur un compte d'entreprise, un administrateur doit d'abord les autoriser.
3. **Essayez :** ouvrez une **nouvelle conversation** et écrivez une phrase du tableau ci-dessous.

Les noms des menus viennent de l'aide de Claude ([plugins](https://support.claude.com/en/articles/13837440-use-plugins-in-claude), lue le 28 décembre 2026). Ils peuvent changer.

## Les six skills

| Skill | Pour qui | À écrire dans Claude |
|---|---|---|
| **L'atelier** | **Participants** | « Utilise la skill kickoff-atelier ». Un simple « hello » peut marcher, sans garantie : [voir plus bas](#pour-quun-simple--hello--suffise) |
| Animer la table | Animateurs | « J'anime la table 3 » |
| Préparer | Organisation | « Prépare le kickoff » |
| Irritants vers FigJam | Organisation | « Mets les irritants sur le board » |
| Récupérer | Organisation | « Récupère les données du kickoff » |
| Galerie | Organisation | « Fabrique la galerie » |

Vous participez à un atelier ? Seule la première vous concerne.

## Si ça ne marche pas

| Ce que vous voyez | Quoi faire |
|---|---|
| Claude répond sans utiliser la skill | Écrivez « Utilise la skill kickoff-atelier », dans une nouvelle conversation |
| Pas de bouton **Add** ou **Upload plugin** | Votre administrateur a sans doute bloqué l'ajout personnel : voir « Installer pour toute l'équipe » |
| Le fichier est refusé | Reprenez le ZIP d'origine, sans l'ouvrir |
| Claude ne trouve pas le Google Sheet | Vérifiez que Google Drive et Google Sheets sont reliés **au même compte**, celui de Trinnov, et que ce compte a accès au dossier du kickoff. Sinon, donnez-lui le lien du dossier |

**Nouvelle version :** avec la façon 2, elle arrive par la marketplace (bouton **Check for updates** pour ne pas attendre). Avec le ZIP, supprimez le plugin et ajoutez le nouveau fichier.

## Installer pour toute l'équipe

Réservé à un administrateur Claude. Les participants n'ont alors rien à installer.

1. Dans **Organization settings > Plugins & skills**, cliquer sur **Add > Upload a plugin** et choisir le ZIP. Pour le jour J, prendre celui de `dist/`, qui contient déjà les liens (voir plus bas).
2. Dans l'onglet **Inventory**, ouvrir le menu du plugin, puis **Default access**, et choisir **Installed by default**. Tester d'abord sur un seul compte.

La synchronisation automatique avec GitHub demande un dépôt **privé** : [les dépôts publics sont refusés](https://support.claude.com/en/articles/13837433-manage-plugins-for-your-organization) pour une organisation. Ce dépôt est public, donc il faut passer par le ZIP.

Chacun doit quand même relier Google Drive et Google Sheets, **les deux avec son compte Trinnov**.

### Pour qu'un simple « hello » suffise

La skill est écrite pour démarrer dès le premier message. Mais Claude choisit lui-même quand ouvrir une skill, et un message d'un seul mot peut ne pas suffire. Le plus sûr, pour le jour J, est un **projet Claude partagé** « Atelier kickoff », avec ces instructions :

```text
Ce projet sert aux ateliers IA du kickoff Trinnov. Dès le premier message, quel qu'il soit (même « hello »), utilise la skill kickoff-atelier : accueille, demande où en est le binôme et guide-le jusqu'au résultat.
```

Les participants ouvrent le lien du projet et disent bonjour. Un projet peut être [partagé avec toute l'organisation](https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects), si l'administrateur l'autorise. **À essayer avant le 14** sur un compte Trinnov.

## Récupérer et Galerie : sur un ordinateur précis

Ces deux skills lisent des fichiers de l'ordinateur. Elles marchent dans **Claude Code** ou **Cowork**, pas dans une conversation classique. Il faut aussi :

- Google Drive pour ordinateur, relié au compte qui voit le dossier du kickoff ;
- Python 3 et Google Chrome.

## Ajouter les liens et modifier une skill

Pour la personne qui gère ce dépôt :

- **Les liens Google** sont trouvés tout seuls : le script du Google Sheet les écrit dans `config-kickoff.json`, dans le dossier Drive du kickoff, et les skills lisent ce fichier. Pour les mettre directement dans le plugin, copier `config.exemple.json` en `config.json`, le remplir, puis lancer `python3 scripts/construire.py`. Le ZIP arrive dans `dist/`.
- **Pour modifier une skill**, tout est dans `skills/`. Changer ensuite `version` dans `.claude-plugin/plugin.json`, puis lancer `python3 scripts/construire.py` : le ZIP est refait. La façon 2 lit directement `skills/`.
- **Un seul texte est commun à quatre skills :** la règle d'ajout d'une ligne. La modifier dans `kickoff-atelier` ; la même commande la recopie dans les trois autres.
- **L'ajout d'une ligne** se fait en un seul appel : Claude crée une ligne neuve et la remplit, sans toucher aux autres. Une formule donne le numéro. L'appel exact est dans [ajouter-une-ligne.md](skills/kickoff-atelier/references/ajouter-une-ligne.md), les formules dans [kickoff.gs](skills/kickoff-preparer/assets/kickoff.gs).

**Ce dépôt est public.** N'y mettez ni nom de participant, ni réponse au formulaire, ni clé d'accès, ni lien vers le Google Sheet ou le dossier Drive. `config.json` et `dist/` restent sur votre ordinateur.

## En savoir plus

- [TESTS.md](TESTS.md) : les outils reliés et une petite procédure de test par skill
- [La spec des ateliers](https://app.notion.com/p/442013577ca68181aaccdadd753edacb) (accès réservé)
