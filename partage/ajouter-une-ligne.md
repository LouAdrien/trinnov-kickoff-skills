# Écrire dans le Google Sheet central, sans perdre de ligne

Plusieurs personnes écrivent en même temps. Quand deux ajouts tombent au même instant, Google peut en écraser un **sans message d'erreur**. D'où la règle : on ajoute, on relit, on vérifie sa clé.

Les noms d'outils sont ceux du connecteur Google Sheets. Ils peuvent varier un peu : cherche le plus proche.

## Ajouter une ligne

1. **Une fois par conversation**, lis les onglets : `get_spreadsheet` avec `fields: ["sheets.properties"]`. Note le `sheetId` de l'onglet voulu.
2. Fabrique une **clé unique** (voir les clés plus bas).
3. Ajoute la ligne avec `update_spreadsheet`. La première valeur est la formule du numéro ; les autres sont du texte simple, dans l'ordre exact des colonnes, `""` pour une case vide :

```json
{"requests": [{"appendCells": {"sheetId": 123456, "fields": "userEnteredValue", "rows": [{"values": [
  {"userEnteredValue": {"formulaValue": "=ROW()-1"}},
  {"userEnteredValue": {"stringValue": "T3-K7QF"}},
  {"userEnteredValue": {"stringValue": "3"}}
]}]}}]}
```

   L'onglet `Remontées` n'a pas de numéro : sa première valeur est directement la clé, en `stringValue`.

4. **Relis** les colonnes A et B (`get_values`, par exemple `'Projets'!A:B` ; colonne A seule pour `Remontées`) et cherche ta clé :
   - présente une fois : la ligne est à toi, son numéro est en colonne A ;
   - absente : la ligne a été écrasée. Recommence à l'étape 3, avec la même clé, quatre essais au plus ;
   - présente deux fois : garde la première, signale l'autre à l'organisation, ne supprime rien.
5. **Relis une seconde fois, toi-même**, une dizaine de secondes plus tard, par exemple après avoir créé le dossier. Un ajout parti au même moment peut arriver juste après ta première lecture. N'annonce le numéro qu'après cette seconde lecture.

Ces vérifications se font **sans rien demander à la personne**.

**Toujours absente après quatre essais** : dis-le clairement, « ton projet n'est pas encore enregistré ». Garde la clé et le contenu dans la conversation, continue l'atelier, et réessaie au message suivant. N'annonce jamais un numéro que tu n'as pas relu dans le Sheet.

Si `appendCells` est refusé : lis la colonne B jusqu'au bout, écris sur la première ligne vide avec `update_formulas`, puis fais les mêmes vérifications.

## Modifier une ligne

1. Relis `'Projets'!A:B` et retrouve la ligne **par la clé ou le numéro**, jamais de mémoire. Le numéro P007 est sur la ligne 8 : numéro + 1.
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
Trier, supprimer ou insérer une ligne. Modifier la ligne d'un autre projet. Réécrire tout l'onglet.
