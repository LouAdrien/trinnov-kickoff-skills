---
name: kickoff-board
description: "Fait le lien entre le Google Sheet central et le board FigJam des ateliers IA du kickoff Trinnov : pose les irritants et opportunités numérotés dans la zone de chaque table (branche de mindmap ou post-it), puis relit après la séance les sujets ajoutés et les votes pour les recopier dans le Sheet. À utiliser par l'équipe d'organisation quand elle parle des irritants à mettre sur FigJam, du board à remplir, à relancer le 14 au matin ou à recopier."
---

# Les sujets, du Sheet au board et retour

## Configuration
Lis `config.json` (lien du Sheet et du board). S'il contient « À_REMPLIR » ou s'il manque, demande les deux liens.

Outils nécessaires : Google Sheets (ou Google Drive, en lecture) et Figma. Le compte Figma doit avoir un **siège « Full » payant** : l'offre gratuite s'arrête à 20 appels par mois. Fais donc **un seul appel** pour poser, et un seul pour relire.

## Poser les sujets (avant le 12, puis le 14 à 10 h 45)

1. Lis l'onglet `Sujets`. Garde les lignes qui ont un numéro et un titre.
2. Signale celles qui n'ont pas de table : propose la table en croisant avec `Participants`, et fais confirmer. Écris la table dans le Sheet avant de poser.
3. Relis les titres. Signale un nom de client, une donnée personnelle ou un propos visant une personne : ce sujet attend un accord avant d'être affiché.
4. Charge les consignes Figma demandées par l'outil (`figma-use`, `figma-use-figjam`).
5. Prends `scripts/poser-sujets.js` et remplace la valeur entre `/*DONNEES*/` et `/*FIN*/` par la liste `[{ numero, titre, prenom, table, type }]`. Ne change rien d'autre. Exécute-le avec `use_figma`.
6. Lis le bilan : `poses`, `deja_presents`, `non_places`. Donne les trois nombres, et la liste des sujets non placés avec la raison.

Le script peut être relancé sans risque : un numéro déjà présent n'est ni posé deux fois, ni réécrit. Une table accueille 11 sujets : 7 branches, puis 4 post-it. Il reste toujours une branche « Nouveau sujet ». Au-delà, dis quels sujets restent à placer à la main.

## Relire le board (une fois, après la séance du matin)

1. Exécute `scripts/lire-board.js` avec `use_figma`, sans rien changer.
2. Compare avec l'onglet `Sujets` :
   - un sujet **avec numéro** : mets à jour `votes`. Si le titre a été complété à la main, propose le nouveau titre ;
   - un sujet **sans numéro** : c'est un ajout. Vérifie d'abord qu'un animateur ne l'a pas déjà enregistré sous un titre proche, puis ajoute-le.
3. Montre les changements prévus par table, puis écris après accord. Pour ajouter une ligne, suis `references/ajouter-une-ligne.md`.
4. Donne le nombre de votes non rattachés : ces tampons sont trop loin d'un sujet, l'animateur doit trancher.

## Si ça bloque
- **Limite d'appels Figma atteinte :** donne la liste des sujets par table, prête à copier-coller sur le board.
- **Board illisible après la séance :** pars d'une photo ou d'un export PDF, et fais relire la liste par l'animateur avant de l'enregistrer.

La galerie ne dépend jamais du board : un problème ici ne bloque pas la fin de journée.
