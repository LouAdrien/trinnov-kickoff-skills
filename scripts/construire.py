#!/usr/bin/env python3
"""Fabrique le plugin à installer dans Claude, avec les six skills.

    python3 scripts/construire.py            dist/, avec les vrais liens de config.json (reste sur l'ordinateur)
    python3 scripts/construire.py --public   telecharger/ et plugin/, avec le seul lien du board (envoyés sur GitHub)

« telecharger » contient le zip, « plugin » le même contenu pour l'installation par marketplace.
Les liens viennent de config.json (jamais envoyé sur GitHub). Les règles communes de partage/
sont copiées dans chaque skill qui écrit dans le Google Sheet.
"""
import json, pathlib, re, shutil, sys, tempfile, zipfile

RACINE = pathlib.Path(__file__).resolve().parent.parent
VERSION = "0.5.0"
ZIP = "kickoff-toutes-les-skills.zip"
AVEC_CONFIG = {"kickoff-atelier", "kickoff-table", "kickoff-board"}
AVEC_ECRITURE = {"kickoff-atelier", "kickoff-table", "kickoff-board", "kickoff-preparer"}
IGNORES = {"__pycache__", ".DS_Store"}


def zipper(dossier, archive, prefixe=""):
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(dossier.rglob("*")):
            if f.is_file():
                info = zipfile.ZipInfo(prefixe + str(f.relative_to(dossier)), (2026, 1, 1, 0, 0, 0))
                info.compress_type, info.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
                z.writestr(info, f.read_bytes())


def assembler(plugin, config):
    """Écrit le plugin complet, avec les six skills, dans le dossier « plugin »."""
    for source in sorted((RACINE / "skills").iterdir()):
        if not (source / "SKILL.md").exists():
            continue
        cible = plugin / "skills" / source.name
        shutil.copytree(source, cible, ignore=shutil.ignore_patterns(*IGNORES))
        if source.name in AVEC_ECRITURE:
            (cible / "references").mkdir(exist_ok=True)
            shutil.copy(RACINE / "partage" / "ajouter-une-ligne.md", cible / "references")
        if source.name in AVEC_CONFIG:
            (cible / "config.json").write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        texte = (cible / "SKILL.md").read_text(encoding="utf-8")
        for lien in re.findall(r"`((?:references|scripts|assets)/[\w.-]+)`", texte):
            if not (cible / lien).exists():
                raise SystemExit(f"{source.name} : {lien} est cité mais absent.")
    (plugin / ".claude-plugin").mkdir()
    (plugin / ".claude-plugin" / "plugin.json").write_text(json.dumps({
        "name": "kickoff-trinnov", "version": VERSION, "description": "Les six skills des ateliers IA du kickoff Trinnov 2027.",
        "author": {"name": "Lou-Adrien Fabre"}}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def construire(sortie, config, dossier=None):
    """Fabrique le zip dans « sortie » et, si demandé, le même plugin en dossier pour la marketplace."""
    sortie.mkdir(exist_ok=True)
    for vieux in sortie.glob("kickoff-*.zip"):
        vieux.unlink()
    with tempfile.TemporaryDirectory() as tmp:
        plugin = pathlib.Path(tmp) / "plugin"
        assembler(plugin, config)
        zipper(plugin, sortie / ZIP)
        if dossier:
            shutil.rmtree(dossier, ignore_errors=True)
            shutil.copytree(plugin, dossier)
    return sortie / ZIP


if __name__ == "__main__":
    reelle = RACINE / "config.json"
    public = "--public" in sys.argv
    config = json.loads((RACINE / "config.exemple.json" if public or not reelle.exists() else reelle).read_text(encoding="utf-8"))
    archive = construire(RACINE / ("telecharger" if public else "dist"), config, RACINE / "plugin" if public else None)
    print(archive.relative_to(RACINE))
    vides = [k for k, v in config.items() if "REMPLIR" in str(v)]
    if vides and not public:
        print("Liens à remplir dans config.json : " + ", ".join(vides) + ". Les skills les chercheront dans Google Drive en attendant.")
