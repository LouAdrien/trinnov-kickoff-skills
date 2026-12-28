# Les fiches

## Fiche sujet (Google Doc, dans le dossier du projet)

Envoie ce HTML à Drive (`create_file`, `contentMimeType: "text/html"`, `parentId` : le dossier du projet) : il devient un Google Doc modifiable. Remplace les crochets. Dans le texte, écris `&amp;`, `&lt;` et `&gt;` pour &, < et >.

```html
<h1>[P007] · [titre]</h1>
<p><b>Table</b> [3] · <b>Binôme</b> [Camille et Noa] · <b>Appui R&amp;D</b> [Sacha] · <b>Sujet</b> [S012]</p>
<h2>Le problème, pour qui</h2><p>[…]</p>
<h2>Exemple réel utilisé</h2><p>[…]</p>
<h2>Résultat attendu à 15 h 10</h2><p>[…]</p>
<h2>Comment on saura que ça marche</h2><p>[…]</p>
<h2>Situation actuelle</h2><p>[durée ou qualité]</p>
<h2>Jusqu'où on veut aller</h2><p>[…]</p>
<h2>Données</h2><p>[Autorisées et disponibles / Plan B : …]</p>
```

Titres en anglais, si le binôme travaille en anglais : The problem, and for whom · Real example · What we want to show at 3:10 pm · How we will know it works · How it works today · How far we want to go · Data.

## Fiche résultat (Google Doc, dans le dossier du projet)

Même méthode que la fiche sujet. Le document s'appelle **toujours** `P007 - fiche résultat`, et chaque réponse reste dans son tableau : c'est ainsi que le Sheet la retrouve.

```html
<h1>[P007] · [titre]</h1>
<p><b>Table</b> [3] · <b>Binôme</b> [Camille et Noa] · <b>Appui R&amp;D</b> [Sacha]</p>
<table>
<tr><td><b>Phrase de résultat</b></td><td>[…]</td></tr>
<tr><td><b>Type</b> (skill, artefact, Lovable ou app locale)</td><td>[skill]</td></tr>
<tr><td><b>État</b> (marche, en partie ou bloqué)</td><td>[marche]</td></tr>
<tr><td><b>Gain</b> (temps, mieux ou nouveau)</td><td>[temps]</td></tr>
<tr><td><b>Avant → après</b></td><td>[45 min → 10 min (estimé)]</td></tr>
<tr><td><b>Retour du testeur</b></td><td>[…]</td></tr>
<tr><td><b>Retour du groupe</b> : que faut-il pour l'utiliser en vrai ?</td><td></td></tr>
<tr><td><b>Suite</b> (je l’utilise dès demain, à améliorer, à partager ou on arrête)</td><td>[je l’utilise dès demain]</td></tr>
<tr><td><b>Responsable</b></td><td>[Camille]</td></tr>
<tr><td><b>Première action</b></td><td>[…]</td></tr>
<tr><td><b>Lien du prototype</b></td><td>[lien, ou vide]</td></tr>
</table>
<p>Vous pouvez corriger ce document à tout moment. Gardez la colonne de gauche telle quelle.</p>
```

- Laisse `Retour du groupe` vide : il se remplit à 15 h 20.
- Une réponse inconnue s'écrit « à compléter ».
- Pour les choix, écris d'abord la valeur exacte en français. Une précision peut suivre : `on arrête (les données ne sont pas accessibles)`.

Intitulés en anglais, si le binôme travaille en anglais : Result in one line · Type · Status · Gain · Before → after · Tester feedback · Group feedback · Next step · Owner · First action · Prototype link. Les choix restent en français, avec la traduction derrière : `temps (time)`.

Dans le Sheet, les mêmes réponses vont dans les colonnes J à S et V, et le lien de la fiche dans la colonne X. Pour les choix, seulement la valeur exacte.

Avant d'enregistrer, montre la fiche ainsi :

> **P007 · Comptes rendus en dix minutes** (table 3, Camille et Noa)
> **Résultat :** Nos notes de réunion deviennent un compte rendu propre, avec les actions.
> **Type :** skill · **État :** marche
> **Gain :** temps, 45 min → 10 min (estimé)
> **Testeur :** clair, mais il manque la date des actions.
> **Suite :** je l’utilise dès demain. Camille l'essaie lundi sur la réunion d'équipe.

## Exemple d'une bonne fiche sujet

- **Le problème, pour qui :** Après chaque réunion, l'équipe support réécrit les notes dans un format différent. Les actions se perdent.
- **Exemple réel :** les notes, anonymisées, de la réunion du 8 janvier.
- **Résultat attendu :** coller des notes et obtenir un compte rendu au format de l'équipe.
- **On saura que ça marche si :** les cinq actions de la réunion sont toutes là, avec un responsable.
- **Situation actuelle :** 45 minutes par réunion, une fois par semaine.
- **Jusqu'où on veut aller :** partir de l'enregistrement audio, envoyer le compte rendu et suivre les actions d'une réunion à l'autre.

Un sujet large, comme « Automatiser le support », se garde tel quel : demande seulement un exemple réel pour commencer.
