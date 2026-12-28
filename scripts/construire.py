#!/usr/bin/env python3
"""Met à jour les fichiers communs des skills, puis fabrique le ZIP à installer dans Claude.

    python3 scripts/construire.py

À lancer après chaque modification. On travaille dans un seul dossier, « skills » : c'est lui que Claude installe
depuis GitHub, et c'est lui qui est mis dans le ZIP.

- La règle d'ajout d'une ligne s'écrit dans kickoff-atelier. Elle est recopiée dans les autres skills qui en ont besoin.
- telecharger/ : le ZIP public, avec le seul lien du board.
- dist/ : le même ZIP avec les vrais liens, si config.json existe. Ces liens restent sur l'ordinateur.
"""
import json, pathlib, re, shutil, zipfile

RACINE = pathlib.Path(__file__).resolve().parent.parent
SKILLS = RACINE / "skills"
FICHE_PLUGIN = RACINE / ".claude-plugin" / "plugin.json"  # le nom et la version
EXEMPLE = RACINE / "config.exemple.json"
ZIP = "kickoff-toutes-les-skills.zip"
REGLE = "references/ajouter-une-ligne.md"
SOURCE_REGLE = "kickoff-atelier"
COPIES_REGLE = ("kickoff-board", "kickoff-preparer", "kickoff-table")
AVEC_CONFIG = ("kickoff-atelier", "kickoff-board", "kickoff-table")
IGNORES = {"__pycache__", ".DS_Store"}


def synchroniser():
    """Recopie la règle et la configuration publique dans les skills concernées."""
    for skill in COPIES_REGLE:
        (SKILLS / skill / "references").mkdir(exist_ok=True)
        shutil.copyfile(SKILLS / SOURCE_REGLE / REGLE, SKILLS / skill / REGLE)
    for skill in AVEC_CONFIG:
        shutil.copyfile(EXEMPLE, SKILLS / skill / "config.json")


def verifier():
    """Un fichier cité dans une skill doit exister."""
    for f in sorted(SKILLS.glob("*/SKILL.md")):
        for lien in re.findall(r"`((?:references|scripts|assets)/[\w.-]+)`", f.read_text(encoding="utf-8")):
            if not (f.parent / lien).exists():
                raise SystemExit(f"{f.parent.name} : {lien} est cité mais absent.")


def construire(sortie, config=None):
    """Met « skills » et la fiche du plugin dans un ZIP. « config » remplace la configuration publique."""
    verifier()
    sortie.mkdir(exist_ok=True)
    fichiers = [FICHE_PLUGIN] + sorted(f for f in SKILLS.rglob("*") if f.is_file() and not IGNORES & set(f.relative_to(RACINE).parts))
    with zipfile.ZipFile(sortie / ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for f in fichiers:
            contenu = f.read_bytes()
            if config and f.name == "config.json":
                contenu = (json.dumps(config, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
            info = zipfile.ZipInfo(f.relative_to(RACINE).as_posix(), (2026, 1, 1, 0, 0, 0))
            info.compress_type, info.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            z.writestr(info, contenu)
    return sortie / ZIP


if __name__ == "__main__":
    synchroniser()
    print("Public :", construire(RACINE / "telecharger").relative_to(RACINE))
    reelle = RACINE / "config.json"
    if reelle.exists():
        config = json.loads(reelle.read_text(encoding="utf-8"))
        print("Avec les liens, à garder sur l'ordinateur :", construire(RACINE / "dist", config).relative_to(RACINE))
        vides = [k for k, v in config.items() if "REMPLIR" in str(v)]
        if vides:
            print("Encore à remplir dans config.json : " + ", ".join(vides) + ". Les skills les chercheront dans Google Drive.")
