# Écrire dans le Google Sheet central, sans perdre de ligne

**Tu n'ajoutes jamais une ligne toi-même.** Tu déposes une demande dans un dossier Drive, et le script du Google Sheet l'inscrit. Il traite les demandes une par une, avec un verrou, et donne le numéro. Deux binômes peuvent donc enregistrer à la même seconde.

Les noms d'outils sont ceux des connecteurs Google Drive et Google Sheets. Ils peuvent varier un peu : cherche le plus proche.

## Trouver le Sheet et les dossiers

Les liens sont dans `config.json`. S'il manque ou contient « À_REMPLIR », cherche dans Google Drive le fichier `config-kickoff.json` (`search_files`, avec `title = 'config-kickoff.json'`) et lis-le : le script du Sheet l'a écrit. S'il y en a plusieurs, ou aucun, demande le lien du dossier du kickoff à l'animateur de la table.

## Ajouter une ligne

1. Fabrique une **clé unique** (voir les clés plus bas) et garde-la.
2. **Dépose la demande** dans Drive avec `create_file` :
   - `parentId` : `dossier_demandes_id`, trouvé dans la configuration ;
   - `title` : la clé, par exemple `T3-K7QF.json` ;
   - `contentMimeType` : `application/json`, et `disableConversionToGoogleType` : `true` ;
   - `textContent` : l'onglet, puis une ou plusieurs lignes, avec les noms exacts des colonnes. Laisse de côté les colonnes vides.

```json
{"onglet": "Projets", "lignes": [{"clé": "T3-K7QF", "table": "3", "binôme": "Camille et Noa", "sujet": "S012", "titre": "Comptes rendus", "statut": "fiche"}]}
```

   Ne donne ni `numéro` ni `dossier` : le script les remplit, et crée le dossier Drive du projet.

3. Dis « J'enregistre, ça prend une à deux minutes », et **continue l'atelier** pendant ce temps.
4. **Relis** les colonnes A et B (`get_values`, par exemple `'Projets'!A:B` ; colonne A seule pour `Remontées`) et cherche ta clé. Si tu peux exécuter du code, attends une minute avec `sleep 60`. Sinon, relis au message suivant.
   - **Présente :** c'est enregistré. Le numéro est en colonne A, le lien du dossier dans `dossier`.
   - **Absente après trois minutes :** regarde dans le dossier des demandes. Un fichier `REFUS - …` dit ce qui ne va pas : corrige et dépose une nouvelle demande, **avec la même clé**. Sinon, demande à l'organisation d'utiliser le menu **Kickoff > Traiter les demandes maintenant**.

Ces vérifications se font **sans rien demander à la personne**. Déposer deux fois la même clé est sans risque : le script ne l'inscrit qu'une fois.

Tant que tu n'as pas relu la ligne, le projet n'est pas enregistré : n'annonce aucun numéro, et garde la clé comme nom provisoire. N'utilise jamais `appendCells` pour aller plus vite : c'est ainsi qu'une ligne en efface une autre.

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
