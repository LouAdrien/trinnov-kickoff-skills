#!/usr/bin/env python3
"""Fabrique 24 projets fictifs et des cas difficiles, pour essayer la récupération et la galerie.

    python3 faux_projets.py essai      crée essai/donnees.json et essai/Projets/
"""
import json, pathlib, struct, sys, zlib, datetime

PROJETS = [  # table, binôme, titre, phrase, type, état, gain, avant → après, suite
    (1, "Camille et Noa", "Comptes rendus de réunion", "Nos notes de réunion deviennent un compte rendu propre, avec les actions et les responsables.", "skill", "marche", "temps", "45 min → 10 min (estimé)", "je l’utilise dès demain"),
    (1, "Sacha et Eden", "Comparer trois devis", "Une page met les devis côte à côte et signale les écarts de prix et de délai.", "artefact", "marche", "mieux", "Un tableur différent à chaque fois → une seule page", "à améliorer"),
    (1, "Alix et Charlie", "Réponses du support", "Une première réponse est préparée à partir de la documentation, avec la source citée.", "skill", "en partie", "temps", "20 min → 5 min (estimé)", "à améliorer"),
    (2, "Loïs et Mahé", "Guide de choix revendeur", "Un revendeur répond à cinq questions et voit le produit adapté à sa salle.", "artefact", "marche", "nouveau", "Impossible avant → deux minutes", "à partager"),
    (2, "Dominique et Ange", "Préparer un salon", "La liste de matériel d'un salon se génère à partir de la taille du stand et des démos prévues.", "artefact", "marche", "temps", "2 h → 20 min (estimé)", "je l’utilise dès demain"),
    (2, "Morgan et Claude", "Traduire les fiches produit", "Les fiches passent en anglais en gardant nos termes techniques.", "skill", "en partie", "temps", "1 jour → 1 h (estimé)", "à améliorer"),
    (3, "Andrea et Sam", "Tri des fichiers de mesure", "Un petit outil lit un dossier de mesures et sort un tableau propre.", "app locale", "marche", "temps", "30 min → 1 min (mesuré)", "je l’utilise dès demain"),
    (3, "Robin et Kim", "Suivi du matériel prêté", "On voit en un coup d'œil qui a quoi, et depuis quand.", "Lovable", "en partie", "mieux", "Des mails éparpillés → une liste à jour", "à améliorer"),
    (3, "Yaël et Jo", "Accueil des nouveaux", "Un parcours de première semaine se construit selon le métier de la personne.", "skill", "marche", "mieux", "Un document générique → un parcours par métier", "à partager"),
    (4, "Lee et Gaël", "Relances de factures", "Trois tons de relance, prêts à relire, à partir d'un exemple inventé.", "skill", "marche", "temps", "15 min → 3 min par relance", "je l’utilise dès demain"),
    (4, "Nour et Stéphane", "Notes de version lisibles", "Les changements techniques deviennent une note que les clients comprennent.", "skill", "marche", "mieux", "Une liste technique → une page claire", "je l’utilise dès demain"),
    (4, "Pascal et Lyn", "Écoute comparée", "Deux réglages se comparent à l'aveugle, avec un vote à la fin.", "artefact", "bloqué", "nouveau", "", "on arrête"),
    (5, "Ariel et Tony", "Veille des appels d'offres", "Un résumé d'une page dit si un appel d'offres nous concerne.", "skill", "en partie", "temps", "1 h → 10 min (estimé)", "à améliorer"),
    (5, "Billie et Marin", "Plan de formation revendeur", "Une formation de deux heures se prépare en choisissant le public et le produit.", "artefact", "marche", "temps", "Une demi-journée → 40 min", "à partager"),
    (5, "Frédérique et Cam", "Fiches de réparation", "Le diagnostic dicté devient une fiche complète, avec les pièces à commander.", "skill", "marche", "temps", "12 min → 4 min (mesuré)", "je l’utilise dès demain"),
    (6, "Jess and Alex", "Meeting notes in two languages", "Notes in French or English become the same clean summary in both.", "skill", "marche", "temps", "40 min → 5 min (estimated)", "je l’utilise dès demain"),
    (6, "Taylor and Jordan", "Trade show follow-up", "Business card notes turn into a short, personal follow-up message.", "skill", "marche", "mieux", "Same message for all → one per person", "à partager"),
    (6, "Casey and Robin", "Room layout helper", "A simple page shows where speakers can go in a rectangular room.", "artefact", "en partie", "nouveau", "Not possible before → a first draft in 5 min", "à améliorer"),
    (7, "Swann et Louison", "Questions fréquentes internes", "On pose une question RH simple et on obtient la réponse avec la page d'origine.", "artefact", "en partie", "temps", "10 min → 1 min (estimé)", "à améliorer"),
    (7, "Maé et Élie", "Contrôle avant expédition", "Une liste de contrôle s'adapte au produit et garde une trace.", "Lovable", "marche", "mieux", "Des oublis chaque mois → une vérification complète", "à partager"),
    (7, "Dany et Ambre", "Photos produit bien nommées", "Les photos sont renommées avec la bonne référence.", "app locale", "marche", "temps", "1 h → 2 min (mesuré)", "je l’utilise dès demain"),
    (8, "Malo et Zoé", "Résumer un long document", "Un document de 40 pages devient une page, avec les points à vérifier.", "skill", "marche", "temps", "2 h → 15 min (estimé)", "je l’utilise dès demain"),
    (8, "Inès et Paul", "Idées de démonstration", "Dix idées de démo selon le lieu, le public et le temps disponible.", "skill", "marche", "nouveau", "Impossible avant → dix idées", "à partager"),
    (8, "Rémi et Lina", "Planning des essais", "Les créneaux d'écoute se répartissent sans conflit.", "artefact", "bloqué", "temps", "", "on arrête"),
]
FONDS = [(222, 231, 255), (232, 222, 255), (255, 235, 214), (214, 245, 238), (255, 224, 230), (226, 240, 214)]


def dessin(chemin, i, l=1200, h=750):
    """Une fausse fenêtre d'application, en PNG, sans bibliothèque."""
    fond, fort = FONDS[i % 6], tuple(max(0, c - 110) for c in FONDS[i % 6])
    blanc, gris = (255, 255, 255), (205, 210, 222)
    m = min(l, h) // 12
    rects = [(m, m, l - m, h - m, blanc), (m, m, l - m, m + m // 2, fort)]
    y = m * 2
    for k in range(20):
        if y + m // 2 > h - m * 1.5:
            break
        fin = m * 2 + (l - m * 4) * (45 + (i * 37 + k * 53) % 55) // 100
        rects.append((m * 2, y, fin, y + m // 3, fort if (k + i) % 4 == 0 else gris))
        y += int(m * .8)
    lignes = []
    for y in range(h):
        ligne = bytearray(bytes(fond) * l)
        for x0, y0, x1, y1, c in rects:
            if y0 <= y < y1:
                ligne[x0 * 3:x1 * 3] = bytes(c) * (x1 - x0)
        lignes.append(b"\0" + bytes(ligne))
    bloc = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    chemin.write_bytes(b"\x89PNG\r\n\x1a\n" + bloc(b"IHDR", struct.pack(">IIBBBBB", l, h, 8, 2, 0, 0, 0)) + bloc(b"IDAT", zlib.compress(b"".join(lignes), 9)) + bloc(b"IEND", b""))


def fabriquer(cible):
    cible = pathlib.Path(cible)
    (cible / "Projets").mkdir(parents=True, exist_ok=True)
    projets, sujets, remontees = [], [], []
    for i, (table, binome, titre, phrase, typ, etat, gain, aa, suite) in enumerate(PROJETS):
        n = f"P{i + 1:03d}"
        dossier = cible / "Projets" / f"{n} - {titre}"
        dossier.mkdir(exist_ok=True)
        dessin(dossier / f"{n} - capture.png", i)
        projets.append({"numéro": n, "clé": f"T{table}-X{i:03d}", "table": str(table), "binôme": binome, "appui R&D": "Noé" if i % 2 else "",
                        "sujet": f"S{i * 2 + 1:03d}", "titre": titre, "statut": "terminé", "point 14h30": ["vert", "orange", "rouge"][i % 3],
                        "phrase de résultat": phrase, "type": typ, "état": etat, "gain": gain, "avant → après": aa or "Pas mesuré",
                        "retour du testeur": "Clair dès le premier essai, il manque juste un exemple.", "retour du groupe": "Un accès au dossier commun. Une personne qui le maintient.",
                        "suite": suite, "responsable": binome.replace(" and ", " et ").split(" et ")[0], "première action": "L'essayer sur un vrai cas la semaine prochaine",
                        "dossier": "https://drive.google.com/drive/folders/exemple", "fiche sujet": "https://docs.google.com/document/d/exemple", "fiche résultat": "https://docs.google.com/document/d/exemple2", "prototype": "", "coup de cœur": ""})
        sujets.append({"numéro": f"S{i * 2 + 1:03d}", "titre": titre, "type": "irritant", "table": str(table), "votes": str(3 + i % 4), "choisi": "oui", "situation": ""})
        sujets.append({"numéro": f"S{i * 2 + 2:03d}", "titre": ["Retrouver la dernière version d'un document", "Réserver une salle d'écoute", "Trop de messages à relire", "Suivre les retours clients",
                       "Préparer les entretiens annuels", "Commander des fournitures"][i % 6] + f" ({i + 1})", "type": "irritant", "table": str(table), "votes": str(i % 3), "choisi": "", "situation": ""})
    for i, (genre, texte, prenom) in enumerate([("accès manquant", "Pouvoir lire le dossier partagé du support depuis Claude.", ""), ("question", "Peut-on utiliser un vrai mail client si on retire les noms ?", ""),
            ("astuce", "Montrer un bon exemple marche mieux qu'une longue explication.", ""), ("apprentissage", "Commencer par un seul cas réel fait gagner une heure.", ""),
            ("envie d’aider", "Aider les autres sur les skills de rédaction.", "Camille"), ("astuce", "montrer un bon exemple marche mieux qu'une longue explication.", "")]):
        remontees.append({"clé": f"P{i + 1:03d}-AAAA", "projet": f"P{i + 1:03d}", "table": "1", "moment": "résultat", "type": genre, "contenu": texte, "réponse souhaitée": "non", "prénom": prenom})

    # ---- Les cas difficiles ----
    fichiers = lambda n: next((cible / "Projets").glob(f"{n} *"))
    vider = lambda n: [f.unlink() for f in fichiers(n).iterdir()]
    P = {p["numéro"]: p for p in projets}
    vider("P003")                                                                    # capture absente
    P["P005"]["phrase de résultat"] = "Un texte beaucoup trop long pour une carte. " * 14
    P["P005"]["titre"] = "Un titre interminable qui raconte tout le projet, son contexte, son histoire et ses vingt-quatre variantes possibles"
    vider("P007"); dessin(fichiers("P007") / "IMG_2041.PNG", 6, 700, 1400)             # image en hauteur, mal nommée
    P["P009"]["titre"] = "<script>alert('x')</script> & « guillemets »"                 # texte piégé
    P["P009"]["prototype"] = "javascript:alert(1)"
    P["P012"]["retour du testeur"] = "Écrire à test@exemple.fr pour la suite"             # donnée personnelle
    vider("P014"); (fichiers("P014") / "capture.png").write_bytes(b"ceci n'est pas une image")
    P["P016"]["gain"] = "argent"                                                        # valeur inconnue
    P["P018"]["gain"], P["P018"]["état"] = "Time", "partial"                            # valeurs en anglais
    vider("P020"); (fichiers("P020") / "demo.mp4").write_bytes(b"\0" * 5000)             # vidéo seule
    (fichiers("P021") / "film.mov").write_bytes(b"\0" * (9 * 1024 * 1024))               # vidéo trop lourde
    P["P001"]["coup de cœur"] = "Alix : on l'a tous voulu (d'accord pour la clôture)"
    P["P004"]["coup de cœur"] = "Marin : une vraie idée nouvelle (d’accord pour la clôture)"
    P["P011"]["coup de cœur"] = "Kim : simple et utile"
    projets.append(dict(P["P002"], **{"numéro": "P025", "phrase de résultat": "", "gain": ""}))   # même clé, moins remplie
    projets.append(dict(P["P008"], **{"numéro": "P026", "clé": "T3-ZZZZ"}))                      # même titre, autre clé
    projets.append({k: "" for k in projets[0]} | {"numéro": "P027", "clé": "T8-VIDE", "table": "8"})  # presque vide

    participants = [{"prénom": f"Prénom{i}", "équipe": "Équipe", "table": str(i % 9 + 1), "rôle": "animateur" if i < 9 else "participant", "langue": "français"} for i in range(69)]
    (cible / "donnees.json").write_text(json.dumps({"genere_le": datetime.datetime.now(datetime.timezone.utc).isoformat(), "Participants": participants,
        "Sujets": sujets, "Projets": projets, "Remontées": remontees, "fichiers": {"P003": [{"nom": "capture oubliée.png"}]}}, ensure_ascii=False, indent=1), encoding="utf-8")
    return cible


if __name__ == "__main__":
    print(f"Faux projets : {fabriquer(sys.argv[1] if len(sys.argv) > 1 else 'essai')}")
