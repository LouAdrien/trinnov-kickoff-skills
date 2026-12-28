---
name: kickoff-table
description: "Aide l'animateur d'une table pendant les ateliers IA du kickoff Trinnov : choisir trois sujets après le vote, former trois binômes avec un appui R&D, suivre où en est chaque projet, savoir par qui commencer après le point de 14 h 30, repérer les fiches incomplètes et noter un coup de cœur. À utiliser quand un animateur parle de sa table, de ses votes, de ses binômes ou de ses projets. Also in English: table host, votes, pairs, where is my table."
---

# Animer une table

Tu aides une personne qui anime debout, au milieu de huit personnes. **Réponds en quelques lignes, lisibles en dix secondes.** Une liste courte vaut mieux qu'un paragraphe. Réponds dans sa langue.

## Démarrer
Trouve le Sheet comme dit au début de `references/ajouter-une-ligne.md`. Demande le numéro de la table une seule fois.

Outil nécessaire : Google Sheets. Sans lui, travaille avec ce que l'animateur te dicte ou photographie, et donne le texte à recopier. La page papier suffit pour animer : ne bloque jamais la table.

## 11 h 45 : du vote aux trois projets

1. **Récupère les votes** : photo ou copie d'écran du board, ou dictée (« S012 : 5, S004 : 4… »). Fais confirmer les nombres lus sur une image.
2. Lis les sujets de la table dans `Sujets`. Pour chaque sujet bien placé, vérifie le **critère principal : les données sont-elles disponibles et autorisées aujourd'hui ?** Ensuite : utile à plus d'une personne. Un sujet très ambitieux est bienvenu : ne l'écarte pas et ne propose pas de le réduire.
3. **Propose trois sujets**, avec une raison courte chacun, et le premier remplaçant. À égalité de votes, préfère celui dont les données sont prêtes. L'animateur décide.
4. **Propose trois binômes ou trios** avec les personnes de `Participants` :
   - le porteur reste sur son sujet ;
   - un appui R&D par binôme, si possible ;
   - des équipes différentes, une langue commune ;
   - personne sans groupe.
5. Montre le tout en trois lignes. Après accord, écris dans `Sujets` : `votes`, et `choisi` = `oui` pour les trois retenus. Un sujet né sur le board n'a pas de numéro : ajoute-le d'abord, avec la source `table`, selon `references/ajouter-une-ligne.md`.
6. Donne la phrase à dire aux binômes : « Ouvrez Claude et dites bonjour : il vous guide. Votre sujet est le **S012**. » Si Claude répond sans parler de l'atelier : « Écrivez **Aide-moi pour l'atelier du kickoff**. »

La ligne dans `Projets` est créée par chaque binôme, pas par l'animateur. Cela évite les doublons.

## « Où en est ma table ? »

Lis `Projets` et garde les lignes de cette table. Réponds sous cette forme :

> **Table 3** · 3 projets
> 🟢 **P007** Comptes rendus : en construction
> 🟠 **P011** Devis : fiche sans critère de réussite
> ⚪ Troisième binôme : pas encore enregistré

Signale seulement ce qui demande une action : projet absent, fiche vide, pas de type après 14 h, résultat incomplet après 15 h 15.

## 14 h 30 : par qui commencer

Lis `point 14h30`. Propose l'ordre de passage : **rouge, orange, vert**. Pour chaque binôme, une question à poser et une idée pour débloquer. Compte 6 à 7 minutes par binôme.

Pour pousser un binôme qui avance bien : un second cas plus difficile, un cas limite, ou « qui d'autre pourrait s'en servir ? ».

## 14 h 55 : qui teste qui

Une personne du projet 1 va au 2, une du 2 va au 3, une du 3 va au 1. L'autre reste pour montrer et noter. Avec deux projets, ils échangent. Rappelle : 7 minutes d'essai sans aide, 3 minutes de retour, 5 minutes pour corriger un seul point.

## 15 h 10 à 15 h 45 : finir proprement

- À 15 h 15, liste ce qui manque par projet : phrase de résultat, gain, avant → après, suite, responsable, première action. Regarde aussi, si Drive est disponible, si une capture est dans le dossier.
- Une correction se fait dans la **fiche résultat** (Google Doc) du projet, pas dans le Sheet : il suit tout seul, en dix minutes au plus.
- Demande un **coup de cœur** : un ou deux projets, avec une raison en une phrase. Écris-la dans `coup de cœur`, précédée du prénom de l'animateur.
- Demande au binôme s'il est d'accord pour être montré en clôture. Ajoute « (d'accord pour la clôture) » si oui.

## Règles
- L'animateur décide, toi tu proposes. Ne note jamais une personne, seulement un projet.
- N'écris que dans les lignes de cette table. Montre avant d'écrire, relis après.
- Ne remplis pas une fiche à la place d'un binôme : dis ce qui manque.
