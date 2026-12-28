---
name: kickoff-galerie
description: "Fabrique la galerie de fin de journée des ateliers IA du kickoff Trinnov : une page à projeter avec les chiffres, les prototypes, les coups de cœur et la suite, un PDF de secours et un QR code. À utiliser par l'équipe d'organisation pour préparer la clôture, la conclusion, la galerie, les chiffres du jour ou le QR code, et pour l'essayer avec de faux projets."
---

# La galerie et la clôture

La page est fabriquée par un programme, à partir de la dernière copie faite par `kickoff-recuperer`. Elle s'ouvre **sans connexion**. Claude aide à choisir et à relire, mais la page n'a pas besoin de lui.

Même environnement que `kickoff-recuperer` : l'ordinateur de l'organisation, Python 3, et Google Chrome pour le PDF. Les deux skills doivent être installées ensemble.

## Essayer avant le jour J

```bash
python3 scripts/faux_projets.py "<dossier d'essai>"
python3 scripts/boucle.py "<dossier d'essai>/donnees.json" --projets "<dossier d'essai>/Projets" --travail "<dossier d'essai>/travail" --pdf --une-fois
```

Cela crée 24 projets fictifs et des cas difficiles : capture absente, texte trop long, doublon, image illisible, vidéo trop lourde, fiche presque vide.

## Le 14 janvier

**Dès 14 h 30**, lance la boucle, en tâche de fond :

```bash
python3 scripts/boucle.py "<Copies/donnees.json>" --projets "<dossier Projets>" --travail "<dossier de travail>" --publier "<dossier Galerie du Drive>" --pdf --lien "<lien partagé>"
```

Toutes les 10 minutes, elle fait une copie, refait la page et dit ce qui manque. Une erreur ne l'arrête pas : la dernière bonne version reste en place, et toutes les versions sont gardées dans `galerie/versions/`.

**À 15 h 45**, fais lancer le menu **Kickoff > Copier les données maintenant** dans le Google Sheet : il reprend les dernières corrections des fiches. Attends que `donnees.json` arrive sur l'ordinateur, arrête la boucle, puis fais un dernier tour avec `--une-fois`. C'est la version de la clôture.

**De 15 h 45 à 16 h 10 :**
1. **Relis toutes les captures** avec la personne : aucune donnée client, aucun mail, aucun visage sans accord. C'est obligatoire, et c'est une personne qui valide.
2. Propose 2 ou 3 projets pour la revue rapide. Pars de la colonne `coup de cœur`, avec l'accord du binôme. Cherche la variété : un gain de temps, une nouveauté, un échec bien compris. Donne une raison par projet et une phrase à dire.
3. Après accord, relance avec `--revue P003,P011`, dans l'ordre choisi. `--masquer P026` retire un doublon.
4. Ouvre `galerie.html` sur l'ordinateur qui projette, **wifi coupé**, puis le PDF.

## Pendant la clôture
Un clic sur un projet l'affiche en grand. Les flèches du clavier passent au suivant. `qr.html` affiche le QR code en plein écran.

## Le lien et le QR code
- Le plus simple : le PDF dans le dossier `Galerie` du Drive, partagé **à Trinnov seulement**. Le programme réécrit le même fichier, pour garder le même lien. À vérifier le 8 janvier.
- Prépare le lien et essaie le QR code la veille, avec un téléphone qui n'est pas le tien.
- Changer le partage : c'est la personne qui le fait.

## Règles
- Les chiffres sont comptés par le programme. N'en ajoute pas, et n'arrange pas une phrase de résultat sans l'accord du binôme.
- Une estimation reste écrite « estimé ».
- La page contient des prénoms : ne la publie jamais en dehors de Trinnov.
