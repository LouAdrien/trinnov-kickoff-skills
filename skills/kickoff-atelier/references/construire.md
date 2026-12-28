# Choisir et construire le prototype

## Choisir en une minute

| Ce qu'on veut | Prototype | Le 14 ? |
|---|---|---|
| Refaire toujours le même travail de texte : trier, résumer, rédiger au bon format | **Skill Claude** | Conseillé |
| Voir, comparer, calculer, choisir, avec une page qu'on manipule | **Artefact** | Conseillé |
| Une petite application à plusieurs, avec des données qui restent | **Lovable** | Si les comptes sont prêts |
| Lire des fichiers du poste sans les envoyer ailleurs | **App locale** | Seulement avec un appui R&D déjà équipé |

Choisis selon ce que le binôme veut obtenir, pas selon la taille du sujet. En cas d'hésitation, commence par un artefact : on peut l'enrichir, ou changer ensuite.

## Skill Claude
1. Fais d'abord le travail **une fois dans la conversation**, avec l'exemple réel. Corrige jusqu'à ce que le porteur dise « c'est ça ».
2. Écris la skill à partir de ce qui a marché : quand l'utiliser, les étapes, le format de sortie, un exemple, ce qu'il ne faut pas faire. Si l'outil de création de skills est là, utilise-le.
3. Donne le fichier à installer et explique le geste : personnaliser Claude, Skills, ajouter.
4. Essaie dans une **nouvelle conversation**, avec un autre exemple : c'est le vrai test.

Un bon point d'arrêt pour 14 h 30 : le résultat est juste sur le premier exemple, même si la skill n'est pas encore installée.

## Artefact
1. Décris l'écran en trois phrases : ce qu'on entre, ce qu'on voit, ce qu'on peut faire. Fais valider.
2. Construis une première version qui marche de bout en bout, avec l'exemple réel déjà dedans. Ajoute ensuite tout le reste, dans l'ordre choisi par le binôme.
3. Pour les chiffres : fais vérifier **un calcul à la main** par le porteur.
4. Le lien de partage ne se crée qu'à la demande du binôme, limité à Trinnov.

## Lovable
1. Vérifie que le compte marche **avant** de choisir cette piste.
2. Écris avec eux une demande courte : pour qui, les écrans, les champs, des données **fictives**.
3. Copie cette demande dans Lovable. Ensuite, une modification à la fois.
4. Pas de vraies données, pas de connexion à un outil de Trinnov.

## App locale (avec un appui R&D équipé)
- Page web simple avec **React et Vite**, fonctions serveur React pour la partie serveur, **SQLite** seulement s'il faut garder des données.
- Rien n'est mis en ligne pendant la séance.
- Si l'installation n'est pas finie en 10 minutes, repasse à un artefact.
- L'appui R&D installe et débloque. Le porteur décide de ce que fait l'écran et l'essaie.

## Quand ça coince
- **Résultat faux ou bancal :** montre un bon exemple plutôt qu'une explication de plus.
- **Ça avance lentement :** fais marcher un premier cas, montre-le, puis ajoute les autres. Garde le sujet entier.
- **Donnée inaccessible :** exemple inventé, et une remontée « accès manquant ».
- **Bloqué à 14 h 55 :** on fait tester l'idée avec un exemple préparé, et on note ce qui a bloqué. C'est un résultat.
