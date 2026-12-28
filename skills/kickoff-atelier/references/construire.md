# Choisir et construire le prototype

## Choisir en une minute

| Ce qu'on veut | Prototype | Le 14 ? |
|---|---|---|
| Refaire toujours le même travail de texte : trier, résumer, rédiger au bon format | **Skill Claude** | Conseillé |
| Voir, comparer, calculer, choisir, avec une page qu'on manipule | **Artefact** | Conseillé |
| Une petite application à plusieurs, avec des données qui restent | **Lovable** | Si les comptes sont prêts |
| Une application avec des données qui restent, ou qui lit des fichiers du poste sans les envoyer ailleurs | **App locale** | Oui, dans l'onglet Code de Claude Desktop. Tu installes ce qu'il faut |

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

## App locale (dans l'onglet Code de Claude Desktop)

La base technique est prête et déjà essayée, dans `assets/modele-app/` : **React et Vite** pour l'écran, **fonctions serveur** (TanStack Start), et un **vrai Postgres intégré** (PGlite). Garde cette base, n'en cherche pas une autre. Il n'y a **ni Docker ni Postgres à installer** : la base de données démarre avec l'app et garde ses données dans le dossier `donnees`.

**Préparer l'ordinateur, avec eux :**
1. Il faut lancer des commandes sur l'ordinateur. Si tu ne peux pas ici, dis-leur : « Dans Claude Desktop, ouvrez l'onglet **Code**, choisissez un nouveau dossier vide, et écrivez : Utilise la skill kickoff-atelier, on construit P007. »
2. Lance `node -v`. Il faut Node 22.12 ou plus récent. Regarde aussi s'il est déjà dans le dossier `kickoff-node` (voir `references/installer-node.md`).
3. **S'il manque ou s'il est trop ancien, installe-le toi-même** avec `references/installer-node.md`. Demande seulement leur accord : c'est gratuit, sans mot de passe administrateur, et ça prend une minute ou deux.

**Créer et lancer l'app :**
1. Prends un dossier vide sur l'ordinateur, hors OneDrive, Google Drive et iCloud : la synchronisation ralentit tout.
2. Lance une seule commande, avec le Node trouvé ou installé : `node scripts/preparer-app.mjs "<dossier>"` (le script est dans cette skill : donne son chemin complet). Elle copie le modèle, installe ses paquets et prépare l'aperçu. Il faut internet, et moins d'une minute en général.
3. Lance « app » dans l'aperçu de Claude, puis ouvre http://localhost:5180. Une liste d'exemple s'affiche : ajoute une ligne, recharge la page, elle est toujours là.
4. Montre-la tout de suite au binôme, puis remplace l'exemple par son sujet.

**Où écrire :**
- `src/base.ts` : les tables. Pour une nouvelle colonne, `alter table … add column if not exists …`. Pas besoin de relancer l'app.
- `src/routes/index.tsx` : le premier écran, avec ses fonctions serveur. Un écran de plus : un nouveau fichier dans `src/routes`.
- Dans les requêtes, passe toujours les valeurs avec `$1`, `$2`, jamais collées dans le texte.
- Un paquet de plus seulement s'il est vraiment nécessaire. `preparer-app.mjs` affiche la commande.

**À dire au binôme, à la fin :** « Pour rouvrir l'app : onglet Code, ce dossier, puis écrivez *Lance l'app*. » L'app et ses données restent sur cet ordinateur.

- Rien n'est mis en ligne pendant la séance. Plus tard, les mêmes requêtes marcheront sur un serveur Postgres.
- Une seule app lancée à la fois par dossier. N'efface jamais `donnees` sans demander.
- Si l'app ne s'affiche pas en 10 minutes, passe à un artefact ou à Lovable, avec le même sujet.
- L'appui R&D débloque si besoin. Le porteur décide de ce que fait l'écran et l'essaie.

## Quand ça coince
- **Résultat faux ou bancal :** montre un bon exemple plutôt qu'une explication de plus.
- **Ça avance lentement :** fais marcher un premier cas, montre-le, puis ajoute les autres. Garde le sujet entier.
- **Donnée inaccessible :** exemple inventé, et une remontée « accès manquant ».
- **Bloqué à 14 h 55 :** on fait tester l'idée avec un exemple préparé, et on note ce qui a bloqué. C'est un résultat.
