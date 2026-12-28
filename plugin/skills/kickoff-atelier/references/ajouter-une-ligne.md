# Écrire dans le Google Sheet central, sans perdre de ligne

**N'écris jamais dans « la première ligne vide ».** Deux personnes peuvent viser la même ligne, et la seconde efface la première sans message d'erreur. À la place, crée une ligne neuve en haut de l'onglet d'ajout et remplis-la **dans le même appel**. Une formule du Sheet donne ensuite le numéro.

Les noms d'outils sont ceux des connecteurs Google Drive et Google Sheets. Ils peuvent varier un peu : cherche le plus proche.

## Trouver le Sheet et les dossiers

Les liens sont dans `config.json`. S'il manque ou contient « À_REMPLIR », cherche dans Google Drive le fichier `config-kickoff.json` (`search_files`, avec `title = 'config-kickoff.json'`) et lis-le : le script du Sheet l'a écrit. S'il y en a plusieurs, ou aucun, demande le lien du dossier du kickoff à l'animateur de la table.

Le connecteur peut afficher `sheet\_id` au lieu de `sheet_id` : ignore ces `\`, dans les noms comme dans les identifiants.

**Google Drive et Google Sheets doivent être reliés au même compte Google.** Si Google Sheets répond « not found » pour un fichier que Drive voit, ou si Drive ne trouve pas `config-kickoff.json`, les comptes sont sans doute différents. Ne crée pas d'autre Sheet. Dis simplement : « Google Drive et Google Sheets ne semblent pas reliés au même compte. Dans les connecteurs de Claude, relie les deux avec ton compte Trinnov, puis dis-moi quand c'est fait. » Si plusieurs comptes Google Drive sont reliés, utilise celui de Trinnov.

## Ajouter une ligne

| Pour ajouter | Onglet d'ajout | `sheetId`, dans la configuration | Valeurs, dans cet ordre |
|---|---|---|---|
| Un projet | `Nouveaux projets` | `feuille_nouveaux_projets` | clé · table · binôme · appui R&D · sujet · titre · statut |
| Un sujet | `Nouveaux sujets` | `feuille_nouveaux_sujets` | clé · titre · type · situation · fréquence et temps perdu · ce qui serait mieux · données · proposé par · équipe · table · source |
| Une remontée | `Remontées` | `feuille_remontees` | clé · projet · table · moment · type · contenu · réponse souhaitée · prénom |

Le `sheetId` est un nombre. S'il manque, lis-le avec `get_spreadsheet`, `fields: ["sheets.properties"]`.

1. Fabrique une **clé unique** (voir les clés plus bas) et garde-la.
2. Envoie **un seul appel** `update_spreadsheet` avec ces deux demandes. Remplace `111` par le `sheetId`, et laisse `{}` pour une valeur vide :

```json
{"requests": [
  {"insertDimension": {"range": {"sheetId": 111, "dimension": "ROWS", "startIndex": 1, "endIndex": 2}, "inheritFromBefore": false}},
  {"updateCells": {"start": {"sheetId": 111, "rowIndex": 1, "columnIndex": 0}, "fields": "userEnteredValue", "rows": [{"values": [
    {"userEnteredValue": {"stringValue": "T3-K7QF"}},
    {"userEnteredValue": {"stringValue": "3"}},
    {"userEnteredValue": {"stringValue": "Camille et Noa"}},
    {},
    {"userEnteredValue": {"stringValue": "S012"}},
    {"userEnteredValue": {"stringValue": "Comptes rendus"}},
    {"userEnteredValue": {"stringValue": "fiche"}}]}]}}
]}
```

   **Ne sépare jamais les deux demandes**, et n'utilise ni `insert_dimension`, ni `appendCells`, ni `update_values` pour ajouter : entre deux appels, un autre binôme peut passer.

3. **Relis** `'Projets'!A:B` (ou `'Sujets'!A:B`, ou `'Remontées'!A:A`) et cherche ta clé. Le numéro est en colonne A. Il ne changera plus.
4. **Clé absente ?** Relis une fois, quelques secondes plus tard, puis cherche-la dans l'onglet d'ajout. Si elle n'y est pas non plus, refais l'étape 2 **avec la même clé**, deux fois au plus, puis passe au secours. Si elle apparaît deux fois, garde le plus petit numéro.

Ces vérifications se font **sans rien demander à la personne**. Tant que tu n'as pas relu ta clé, le projet n'est pas enregistré : n'annonce aucun numéro.

**À la main, en secours :** dans l'onglet d'ajout, clic droit sur la ligne 2, insérer une ligne au-dessus, puis la remplir. Une clé quelconque suffit.

## Modifier une ligne

1. Relis `'Projets'!A:B` et retrouve la ligne **par la clé ou le numéro**, jamais de mémoire. Le numéro P007 est sur la ligne 8 : numéro + 1. On modifie dans `Projets` ou `Sujets`, où la ligne ne bouge pas, jamais dans l'onglet d'ajout.
2. Écris seulement tes colonnes avec `update_values`, par exemple `'Projets'!H8:N8`. `null` laisse une case intacte, `""` la vide.
3. Relis la ligne et compare avec ce que tu voulais écrire.

## Les clés

| Onglet | Clé | Exemple |
|---|---|---|
| `Projets` | `T` + table + `-` + 4 lettres ou chiffres au hasard | `T3-K7QF` |
| `Sujets` ajouté en séance | `T` + table + `-S-` + 4 au hasard | `T3-S-M2XA` |
| `Remontées` | numéro du projet + `-` + 4 au hasard (ou `T` + table si pas de projet) | `P007-9BCD` |

## Les colonnes, dans l'ordre

**Projets** : A `numéro` · B `clé` · C `table` · D `binôme` · E `appui R&D` · F `sujet` · G `titre` · H `statut` · I `point 14h30` · J `phrase de résultat` · K `type` · L `état` · M `gain` · N `avant → après` · O `retour du testeur` · P `retour du groupe` · Q `suite` · R `responsable` · S `première action` · T `dossier` · U `fiche sujet` · V `prototype` · W `coup de cœur` · X `fiche résultat`

**Sujets** : A `numéro` · B `clé` · C `titre` · D `type` · E `situation` · F `fréquence et temps perdu` · G `ce qui serait mieux` · H `données` · I `proposé par` · J `équipe` · K `table` · L `votes` · M `choisi` · N `source`

**Remontées** : A `clé` · B `projet` · C `table` · D `moment` · E `type` · F `contenu` · G `réponse souhaitée` · H `prénom`

`table` contient le numéro seul : `3`, pas `Table 3`.

## Les valeurs à respecter

| Colonne | Valeurs |
|---|---|
| Projets, `statut` | fiche, construction, test, terminé, abandonné |
| Projets, `point 14h30` | vert, orange, rouge |
| Projets, `type` | skill, artefact, Lovable, app locale |
| Projets, `état` | marche, en partie, bloqué |
| Projets, `gain` | temps, mieux, nouveau |
| Projets, `suite` | je l’utilise dès demain, à améliorer, à partager, on arrête |
| Sujets, `type` | irritant, opportunité |
| Sujets, `données` | oui, non, je ne sais pas |
| Sujets, `choisi` | oui, non |
| Sujets, `source` | formulaire, board, table |
| Remontées, `moment` | matin, 14h30, résultat, groupe |
| Remontées, `type` | apprentissage, question, accès manquant, astuce, envie d’aider |
| Remontées, `réponse souhaitée` | oui, non |

Écris ces valeurs en français, même si la conversation est en anglais.

## À ne jamais faire
Trier ou supprimer une ligne. Insérer une ligne ailleurs qu'en haut d'un onglet d'ajout. Modifier la ligne d'un autre projet. Réécrire tout l'onglet.
