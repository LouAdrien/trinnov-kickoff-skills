#!/usr/bin/env python3
"""Fabrique les fichiers zip à installer dans Claude : un par skill, plus un avec les six.

    python3 scripts/construire.py            dans dist/, avec les vrais liens de config.json (reste sur l'ordinateur)
    python3 scripts/construire.py --public   dans telecharger/, avec le seul lien du board (envoyé sur GitHub)

Les liens viennent de config.json (jamais envoyé sur GitHub). Les règles communes de partage/
sont copiées dans chaque skill qui écrit dans le Google Sheet.
"""
import json, pathlib, re, shutil, sys, tempfile, zipfile

RACINE = pathlib.Path(__file__).resolve().parent.parent
VERSION = "0.2.0"
AVEC_CONFIG = {"kickoff-atelier", "kickoff-table", "kickoff-board"}
AVEC_ECRITURE = {"kickoff-atelier", "kickoff-table", "kickoff-board"}
IGNORES = {"__pycache__", ".DS_Store"}


def zipper(dossier, archive, prefixe=""):
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(dossier.rglob("*")):
            if f.is_file():
                info = zipfile.ZipInfo(prefixe + str(f.relative_to(dossier)), (2026, 1, 1, 0, 0, 0))
                info.compress_type, info.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
                z.writestr(info, f.read_bytes())


def construire(sortie, config):
    sortie.mkdir(exist_ok=True)
    for vieux in sortie.glob("*.zip"):
        vieux.unlink()
    with tempfile.TemporaryDirectory() as tmp:
        plugin = pathlib.Path(tmp) / "plugin"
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
            zipper(cible, sortie / f"{source.name}.zip", f"{source.name}/")
        (plugin / ".claude-plugin").mkdir()
        (plugin / ".claude-plugin" / "plugin.json").write_text(json.dumps({
            "name": "kickoff-trinnov", "version": VERSION, "description": "Les six skills des ateliers IA du kickoff Trinnov 2027.",
            "author": {"name": "Lou-Adrien Fabre"}}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        zipper(plugin, sortie / "kickoff-toutes-les-skills.zip")
    return sorted(f.name for f in sortie.glob("*.zip"))


if __name__ == "__main__":
    reelle = RACINE / "config.json"
    public = "--public" in sys.argv
    exemple = public or not reelle.exists()
    config = json.loads((RACINE / "config.exemple.json" if exemple else reelle).read_text(encoding="utf-8"))
    sortie = "telecharger" if public else "dist"
    for nom in construire(RACINE / sortie, config):
        print(f"{sortie}/{nom}")
    vides = [k for k, v in config.items() if "REMPLIR" in v]
    if vides and not public:
        print("Liens à remplir dans config.json : " + ", ".join(vides) + ". Les skills les demanderont en attendant.")
