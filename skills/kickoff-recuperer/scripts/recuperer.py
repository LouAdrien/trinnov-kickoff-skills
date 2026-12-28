#!/usr/bin/env python3
"""Fait une copie datée et vérifiée des données du kickoff. Ne modifie jamais la source.

    python3 recuperer.py SOURCE --projets DOSSIER --sortie copies

SOURCE   Copies/donnees.json (écrit toutes les 10 minutes par le Sheet), ou le Sheet téléchargé
         en .xlsx, ou un dossier contenant un fichier .csv par onglet.
DOSSIER  le dossier « Projets » du Drive, tel qu'il apparaît sur cet ordinateur. Facultatif.

Résultat, dans copies/AAAA-MM-JJ_HHMMSS/ : donnees.json, medias/, rapport.md.
Aucune installation nécessaire : Python 3 seul. Sur Mac, les images sont réduites avec « sips ».
"""
import argparse, csv, datetime, json, pathlib, re, shutil, subprocess, sys, unicodedata, zipfile
import xml.etree.ElementTree as ET

ONGLETS = ["Participants", "Sujets", "Projets", "Remontées"]
PREFIXES = {"Sujets": "S", "Projets": "P"}
IMAGES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".heic", ".heif", ".tif", ".tiff", ".bmp"}
IMAGES_WEB = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
VIDEOS = {".mp4", ".mov", ".webm", ".m4v"}
SONS = {".mp3", ".m4a", ".wav", ".ogg", ".aac"}
MEDIA_MAX = 8 * 1024 * 1024      # au-delà, la galerie renvoie vers Drive
IMAGE_BRUTE_MAX = 3 * 1024 * 1024
CHOIX = {
    "type": {"skill": ["skill"], "artefact": ["artefact", "artifact"], "Lovable": ["lovable"], "app locale": ["app", "locale"]},
    "état": {"en partie": ["partie", "partial"], "bloqué": ["bloqu", "blocked"], "marche": ["marche", "works", "ok"]},
    "gain": {"temps": ["temps", "time"], "mieux": ["mieux", "better"], "nouveau": ["nouveau", "new"]},
    "suite": {"je l’utilise dès demain": ["demain", "tomorrow"], "à améliorer": ["amelior", "improve"],
              "à partager": ["partag", "share"], "on arrête": ["arret", "stop"]},
}
ATTENDUS = [("binôme", "binôme"), ("phrase de résultat", "phrase de résultat"), ("type", "type"), ("état", "état"),
            ("gain", "gain"), ("avant → après", "avant → après"), ("suite", "suite"),
            ("responsable", "responsable"), ("première action", "première action"), ("fiche sujet", "lien de la fiche sujet"), ("fiche résultat", "lien de la fiche résultat")]
SENSIBLE = [("adresse mail", r"[\w.+-]+@[\w-]+\.[\w.]+"), ("numéro de téléphone", r"(?<!\d)(?:\+33|0)[1-9](?:[ .-]?\d{2}){4}(?!\d)"),
            ("IBAN", r"\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}"), ("mot de passe", r"(?i)\b(?:mot de passe|password|mdp)\s*[:=]")]


def simple(t):
    t = unicodedata.normalize("NFD", str(t or ""))
    return " ".join("".join(c for c in t if unicodedata.category(c) != "Mn").lower().split())


# ---------- Lecture ----------

def en_lignes(tableau, onglet):
    """Première ligne = noms des colonnes. Les lignes vides (hors numéro) sont ignorées."""
    if not tableau:
        return []
    noms = [str(n).strip() for n in tableau[0]]
    lignes = []
    for rang, valeurs in enumerate(tableau[1:], start=1):
        ligne = {n: str(valeurs[i]).strip() if i < len(valeurs) and valeurs[i] is not None else "" for i, n in enumerate(noms) if n}
        if not any(v for k, v in ligne.items() if k != "numéro"):
            continue
        p = PREFIXES.get(onglet)
        if p:
            brut = ligne.get("numéro", "")
            if re.fullmatch(r"\d+(\.0)?", brut):
                ligne["numéro"] = f"{p}{int(float(brut)):03d}"
            elif not brut:
                ligne["numéro"] = f"{p}{rang:03d}"
                ligne["_numero_deduit"] = True
        lignes.append(ligne)
    return lignes


def lire_xlsx(chemin):
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    rid = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
    with zipfile.ZipFile(chemin) as z:
        partages = []
        if "xl/sharedStrings.xml" in z.namelist():
            for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns):
                partages.append("".join(t.text or "" for t in si.iter(f"{{{ns['m']}}}t")))
        cibles = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        donnees = {}
        for feuille in ET.fromstring(z.read("xl/workbook.xml")).find("m:sheets", ns):
            nom = feuille.get("name")
            if nom not in ONGLETS:
                continue
            cible = cibles[feuille.get(rid)].lstrip("/")
            racine = ET.fromstring(z.read(cible if cible.startswith("xl/") else "xl/" + cible))
            tableau = []
            for row in racine.iter(f"{{{ns['m']}}}row"):
                valeurs = {}
                for c in row.findall("m:c", ns):
                    lettres = re.match(r"[A-Z]+", c.get("r")).group()
                    col = 0
                    for l in lettres:
                        col = col * 26 + ord(l) - 64
                    v = c.find("m:v", ns)
                    if c.get("t") == "s" and v is not None:
                        texte = partages[int(v.text)]
                    elif c.get("t") == "inlineStr":
                        texte = "".join(t.text or "" for t in c.iter(f"{{{ns['m']}}}t"))
                    else:
                        texte = v.text if v is not None and v.text else ""
                    valeurs[col - 1] = texte
                index = int(row.get("r")) - 1
                while len(tableau) < index:
                    tableau.append([])
                tableau.append([valeurs.get(i, "") for i in range(max(valeurs, default=-1) + 1)])
            donnees[nom] = en_lignes(tableau, nom)
    return donnees


def lire_source(source):
    source = pathlib.Path(source)
    if source.is_dir():
        donnees = {}
        for nom in ONGLETS:
            # Google nomme chaque export « Titre du Sheet - Onglet.csv », et le titre contient déjà « projets ».
            f = next((f for f in sorted(source.glob("*.csv")) if simple(f.stem.split(" - ")[-1]) == simple(nom)), None)
            if f:
                with open(f, encoding="utf-8-sig", newline="") as flux:
                    donnees[nom] = en_lignes(list(csv.reader(flux)), nom)
    elif source.suffix.lower() == ".xlsx":
        donnees = lire_xlsx(source)
    else:
        donnees = json.loads(source.read_text(encoding="utf-8"))
    if "Projets" not in donnees:
        raise SystemExit(f"Onglet « Projets » introuvable dans {source}. Rien n'a été copié.")
    return donnees


# ---------- Captures ----------

def reduire(source, cible):
    """Convertit une image en JPEG de 1400 px au plus. Renvoie le nom du fichier créé, ou None."""
    if shutil.which("sips"):
        r = subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "78", "-Z", "1400", str(source),
                            "--out", str(cible.with_suffix(".jpg"))], capture_output=True)
        if r.returncode == 0 and cible.with_suffix(".jpg").exists():
            return cible.with_suffix(".jpg").name
    try:
        from PIL import Image
        with Image.open(source) as im:
            im = im.convert("RGB")
            im.thumbnail((1400, 1400))
            im.save(cible.with_suffix(".jpg"), quality=78)
        return cible.with_suffix(".jpg").name
    except Exception:
        pass
    if source.suffix.lower() in IMAGES_WEB and source.stat().st_size <= IMAGE_BRUTE_MAX and est_image(source):
        shutil.copyfile(source, cible.with_suffix(source.suffix.lower()))
        return cible.with_suffix(source.suffix.lower()).name
    return None


def est_image(f):
    debut = f.read_bytes()[:12]
    return debut.startswith((b"\x89PNG", b"\xff\xd8", b"GIF8")) or debut[8:12] == b"WEBP"


def genre(suffixe):
    s = suffixe.lower()
    return "image" if s in IMAGES else "vidéo" if s in VIDEOS else "son" if s in SONS else None


def medias_du_projet(numero, dossiers, sortie, signaler):
    fichiers = [f for d in dossiers.get(numero, []) for f in d.rglob("*") if f.is_file() and not f.name.startswith(".") and genre(f.suffix)]
    fichiers.sort(key=lambda f: ("capture" not in simple(f.name), -f.stat().st_mtime))
    gardes = []
    for g in ("image", "vidéo", "son"):
        for f in [f for f in fichiers if genre(f.suffix) == g]:
            try:
                if g == "image":
                    nom = reduire(f, sortie / numero)
                    if not nom:
                        signaler("à corriger", numero, f"image illisible : {f.name}")
                        continue
                elif f.stat().st_size > MEDIA_MAX:
                    signaler("info", numero, f"{'vidéo trop lourde' if g == 'vidéo' else 'son trop lourd'} pour la page ({f.stat().st_size // 1048576} Mo) : à ouvrir dans Drive")
                    break
                else:
                    nom = f"{numero}-{'video' if g == 'vidéo' else 'son'}{f.suffix.lower()}"
                    shutil.copyfile(f, sortie / nom)
                gardes.append({"genre": g, "fichier": f"medias/{nom}", "origine": f.name})
                break
            except OSError as err:
                signaler("à corriger", numero, f"fichier impossible à lire : {f.name} ({err.strerror})")
    return gardes


# ---------- Vérifications ----------

def ranger(colonne, valeur):
    v = simple(valeur)
    if not v:
        return "", True
    for officiel, mots in CHOIX[colonne].items():
        if v == simple(officiel) or any(m in v for m in mots):
            return officiel, True
    return "", False


def verifier(donnees, dossiers, medias, signaler):
    projets, par_cle, titres, sujets_pris = [], {}, {}, {}
    sujets = {s["numéro"]: s for s in donnees.get("Sujets", [])}
    for p in donnees["Projets"]:
        n = p.get("numéro") or "?"
        p = dict(p, **{"numéro": n})
        cle = p.get("clé", "")
        if p.pop("_numero_deduit", False):
            signaler("à corriger", n, "numéro vide dans le Sheet : déduit de la place de la ligne")
        p["table"] = re.sub(r"\D", "", p.get("table", ""))
        if not p["table"]:
            signaler("à compléter", n, "table manquante")
        if not p.get("titre"):
            s = sujets.get(p.get("sujet", ""))
            p["titre"] = s["titre"] if s and s.get("titre") else ""
            signaler("à compléter", n, "titre manquant" + (" : repris du sujet" if p["titre"] else ""))
        for colonne in CHOIX:
            valeur, connue = ranger(colonne, p.get(colonne, ""))
            if not connue:
                signaler("à corriger", n, f"{colonne} : « {p[colonne][:40]} » n'est pas dans la liste")
            p[colonne] = valeur
        p["medias"] = medias_du_projet(n, dossiers, medias, signaler)
        p["manques"] = [nom for colonne, nom in ATTENDUS if not p.get(colonne)]
        if not p["medias"]:
            dans_drive = [f["nom"] for f in donnees.get("fichiers", {}).get(n, []) if genre(pathlib.Path(f["nom"]).suffix)]
            if dans_drive:
                signaler("à corriger", n, f"capture présente dans Drive mais pas sur cet ordinateur : {dans_drive[0]}")
            else:
                p["manques"].append("capture")
        if p["manques"]:
            signaler("à compléter", n, ", ".join(p["manques"]))
        if len(p.get("phrase de résultat", "")) > 160:
            signaler("info", n, "phrase de résultat longue : coupée sur la carte, entière au clic")
        if p.get("sujet") and p["sujet"] not in sujets:
            signaler("info", n, f"sujet {p['sujet']} introuvable dans l'onglet Sujets")
        for nom, motif in SENSIBLE:
            if any(re.search(motif, str(v)) for k, v in p.items() if k not in ("dossier", "fiche sujet", "fiche résultat", "prototype", "medias", "manques")):
                signaler("à corriger", n, f"{nom} dans le texte : à retirer avant projection")
        # Doublons
        if cle and cle in par_cle:
            premier = par_cle[cle]
            signaler("à corriger", n, f"même clé que {premier['numéro']} : la ligne la plus remplie est gardée")
            if len(p["manques"]) < len(premier["manques"]):
                projets[projets.index(premier)] = p
                par_cle[cle] = p
            continue
        if cle:
            par_cle[cle] = p
        titre = (p["table"], simple(p["titre"]))
        if p["titre"] and titre in titres:
            signaler("à corriger", n, f"même table et même titre que {titres[titre]} : doublon probable")
        titres.setdefault(titre, n)
        if p.get("sujet"):
            if p["sujet"] in sujets_pris and titres.get(titre) == n:
                signaler("info", n, f"même sujet que {sujets_pris[p['sujet']]}")
            sujets_pris.setdefault(p["sujet"], n)
        projets.append(p)
    connus = {p["numéro"] for p in projets}
    for r in donnees.get("Remontées", []):
        if r.get("projet") and r["projet"] not in connus:
            signaler("info", r["projet"], "remontée liée à un projet introuvable")
        for nom, motif in SENSIBLE:
            if re.search(motif, r.get("contenu", "")):
                signaler("à corriger", r.get("projet") or "remontée", f"{nom} dans une remontée : à retirer avant projection")
    return projets, sujets_pris


def rapport(projets, controles, participants, dossier):
    tables = {p["numéro"]: p["table"] or "?" for p in projets}
    lignes = [f"# Contrôle de la copie {dossier.name}", "",
              f"{len(projets)} projets, dont {sum(not p['manques'] for p in projets)} complets et {sum(bool(p['medias']) for p in projets)} avec une capture.", ""]
    par_table = {}
    for p in projets:
        par_table.setdefault(p["table"] or "?", []).append(p["numéro"])
    attendues = sorted({re.sub(r"\D", "", p.get("table", "")) for p in participants} - {""}, key=int)
    absentes = [t for t in attendues if t not in par_table]
    if absentes:
        lignes += [f"**Aucun projet enregistré pour la table {', '.join(absentes)}.**", ""]
    for niveau, titre in (("à corriger", "À corriger avant projection"), ("à compléter", "À compléter"), ("info", "Pour information")):
        choisis = [c for c in controles if c["niveau"] == niveau]
        if not choisis:
            continue
        lignes += [f"## {titre}", "", "| Table | Projet | Point |", "|---|---|---|"]
        choisis.sort(key=lambda c: (int(tables.get(c["projet"], "99")) if tables.get(c["projet"], "99").isdigit() else 99, c["projet"]))
        lignes += [f"| {tables.get(c['projet'], '')} | {c['projet']} | {c['point'].replace('|', '/')} |" for c in choisis] + [""]
    if not controles:
        lignes += ["Rien à signaler.", ""]
    return "\n".join(lignes)


def recuperer(source, projets_dir, sortie, maintenant=None):
    maintenant = maintenant or datetime.datetime.now()
    donnees = lire_source(source)
    sortie = pathlib.Path(sortie)
    provisoire = sortie / f".en-cours-{maintenant:%H%M%S%f}"
    (provisoire / "medias").mkdir(parents=True)
    try:
        controles = []
        signaler = lambda niveau, projet, point: controles.append({"niveau": niveau, "projet": projet, "point": point})
        dossiers = {}
        if projets_dir:
            base = pathlib.Path(projets_dir).expanduser()
            if not base.is_dir():
                raise SystemExit(f"Dossier des projets introuvable : {base}. Rien n'a été copié.")
            for d in sorted(base.iterdir()):
                m = re.match(r"P\d{3,}", d.name)
                if d.is_dir() and m:
                    dossiers.setdefault(m.group(), []).append(d)
        projets, pris = verifier(donnees, dossiers, provisoire / "medias", signaler)
        choisis = set(pris) | {s["numéro"] for s in donnees.get("Sujets", []) if simple(s.get("choisi")) == "oui"}
        genere = donnees.get("genere_le", "")
        if genere:
            age = (datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(genere.replace("Z", "+00:00"))).total_seconds() / 60
            if age > 20:
                signaler("info", "", f"la copie du Sheet a {round(age)} minutes : vérifier que l'export automatique tourne")
        copie = {
            "copie_le": maintenant.isoformat(timespec="seconds"), "source_le": genere, "projets": projets,
            "sujets": [dict({k: s.get(k, "") for k in ("numéro", "titre", "type", "table", "votes", "situation")}, choisi=s["numéro"] in choisis)
                       for s in donnees.get("Sujets", [])],
            "remontees": [{k: r.get(k, "") for k in ("projet", "table", "moment", "type", "contenu", "réponse souhaitée", "prénom")} for r in donnees.get("Remontées", [])],
            "nb_participants": len([p for p in donnees.get("Participants", []) if simple(p.get("rôle")) != "animateur"]),
            "controles": controles,
        }
        (provisoire / "donnees.json").write_text(json.dumps(copie, ensure_ascii=False, indent=1), encoding="utf-8")
        final = sortie / f"{maintenant:%Y-%m-%d_%H%M%S}"
        (provisoire / "rapport.md").write_text(rapport(projets, controles, donnees.get("Participants", []), final), encoding="utf-8")
        provisoire.rename(final)      # la copie n'apparaît que lorsqu'elle est complète
        return final, copie
    finally:
        shutil.rmtree(provisoire, ignore_errors=True)


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("source")
    a.add_argument("--projets", help="dossier Projets du Drive sur cet ordinateur")
    a.add_argument("--sortie", default="copies")
    args = a.parse_args()
    dossier, copie = recuperer(args.source, args.projets, args.sortie)
    n = lambda niveau: sum(c["niveau"] == niveau for c in copie["controles"])
    print(f"Copie : {dossier}")
    print(f"{len(copie['projets'])} projets, {sum(bool(p['medias']) for p in copie['projets'])} avec capture, "
          f"{len(copie['sujets'])} sujets, {len(copie['remontees'])} remontées.")
    print(f"À corriger : {n('à corriger')} · À compléter : {n('à compléter')} · Pour information : {n('info')}")
    print(f"Détail : {dossier / 'rapport.md'}")
