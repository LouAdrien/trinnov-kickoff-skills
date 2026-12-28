"""python3 -m unittest discover tests     Récupération, galerie, QR code, cohérence et paquets."""
import argparse, contextlib, csv, io, json, pathlib, re, sys, tempfile, unittest, zipfile

RACINE = pathlib.Path(__file__).resolve().parent.parent
sys.path[:0] = [str(RACINE / "skills/kickoff-recuperer/scripts"), str(RACINE / "skills/kickoff-galerie/scripts"), str(RACINE / "scripts")]
sys.dont_write_bytecode = True
import boucle, construire, faux_projets, galerie, qr, recuperer


def options(*a):
    return galerie.arguments(argparse.ArgumentParser()).parse_args(a)


def en_xlsx(chemin, onglets):
    """Un .xlsx minimal, comme Google Sheets les exporte : numéro stocké en nombre."""
    x = lambda t: str(t).replace("&", "&amp;").replace("<", "&lt;")
    with zipfile.ZipFile(chemin, "w") as z:
        z.writestr("xl/workbook.xml", '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
                   "".join(f'<sheet name="{n}" sheetId="{i}" r:id="r{i}"/>' for i, n in enumerate(onglets, 1)) + "</sheets></workbook>")
        z.writestr("xl/_rels/workbook.xml.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
                   "".join(f'<Relationship Id="r{i}" Target="worksheets/sheet{i}.xml"/>' for i in range(1, len(onglets) + 1)) + "</Relationships>")
        for i, tableau in enumerate(onglets.values(), 1):
            lignes = ""
            for l, valeurs in enumerate(tableau, 1):
                cellules = "".join((f'<c r="{chr(64 + k)}{l}"><v>{v}</v></c>' if isinstance(v, (int, float)) else f'<c r="{chr(64 + k)}{l}" t="inlineStr"><is><t>{x(v)}</t></is></c>')
                                   for k, v in enumerate(valeurs, 1) if v != "")
                lignes += f'<row r="{l}">{cellules}</row>'
            z.writestr(f"xl/worksheets/sheet{i}.xml", f'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>{lignes}</sheetData></worksheet>')


class Chaine(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.base = faux_projets.fabriquer(pathlib.Path(cls.tmp.name) / "essai")
        cls.copie, cls.d = recuperer.recuperer(cls.base / "donnees.json", cls.base / "Projets", cls.base / "copies")
        cls.p = {p["numéro"]: p for p in cls.d["projets"]}
        cls.points = [(c["niveau"], c["projet"], c["point"]) for c in cls.d["controles"]]

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def signale(self, projet, mot):
        self.assertTrue(any(p == projet and mot in t for _, p, t in self.points), f"{projet} : « {mot} » non signalé")

    def test_cas_difficiles_signales(self):
        for projet, mot in [("P003", "capture"), ("P005", "longue"), ("P012", "mail"), ("P014", "illisible"), ("P016", "argent"),
                            ("P021", "trop lourde"), ("P025", "même clé"), ("P026", "doublon"), ("P027", "phrase de résultat")]:
            self.signale(projet, mot)

    def test_doublon_de_cle_garde_la_ligne_remplie(self):
        self.assertIn("P002", self.p)
        self.assertNotIn("P025", self.p)

    def test_valeurs_anglaises_rangees(self):
        self.assertEqual((self.p["P018"]["gain"], self.p["P018"]["état"]), ("temps", "en partie"))

    def test_table_sans_projet(self):
        self.assertIn("table 9", (self.copie / "rapport.md").read_text(encoding="utf-8"))

    def test_source_intacte_et_copie_separee(self):
        avant = (self.base / "donnees.json").read_bytes()
        recuperer.recuperer(self.base / "donnees.json", None, self.base / "autres")
        self.assertEqual(avant, (self.base / "donnees.json").read_bytes())

    def test_page_complete_sure_et_autonome(self):
        sortie = self.base / "g"
        chemin, n, _ = galerie.fabriquer(self.copie, options("--sortie", str(sortie), "--lien", "https://exemple.fr/g"))
        t = chemin.read_text(encoding="utf-8")
        self.assertEqual(n, 26)
        self.assertEqual(t.count('<section class="detail"'), 26)
        self.assertNotIn("<script>alert", t)
        self.assertNotIn("javascript:alert", t)
        self.assertNotRegex(t, r'(?:src|srcset)="(?!data:)|<link|@import|url\(')     # rien à charger sur internet
        self.assertLess(chemin.stat().st_size, 15 * 1024 * 1024)
        self.assertTrue((sortie / "qr.html").exists())

    def test_echec_garde_la_galerie_precedente(self):
        a = options("--sortie", "x")
        a.source, a.projets, a.travail, a.publier = str(self.base / "donnees.json"), str(self.base / "Projets"), str(self.base / "t"), None
        with contextlib.redirect_stdout(io.StringIO()):
            bon = boucle.tour(a).read_bytes()
            casse = self.base / "casse.json"
            casse.write_text('{"Projets": [', encoding="utf-8")
            a.source = str(casse)
            with self.assertRaises(Exception):
                boucle.tour(a)
        self.assertEqual(bon, (self.base / "t/galerie/galerie.html").read_bytes())
        self.assertEqual([d for d in (self.base / "t/copies").iterdir() if d.name.startswith(".")], [])

    def test_meme_fichier_reecrit(self):
        f = self.base / "meme.html"
        f.write_text("long contenu précédent", encoding="utf-8")
        inode = f.stat().st_ino
        galerie.reecrire(f, b"court")
        self.assertEqual((f.read_bytes(), f.stat().st_ino), (b"court", inode))

    def test_excel_et_csv(self):
        tableau = [["numéro", "clé", "table", "titre", "phrase de résultat"], [1, "T3-A", "3", "Devis & co", "Ça marche"], [], [3, "T4-B", "4", "Salon", ""]]
        en_xlsx(self.base / "k.xlsx", {"Projets": tableau, "Autre": [["x"]]})
        dossier = self.base / "csv"
        dossier.mkdir()
        for autre in ("Nouveaux projets", "Participants"):
            (dossier / f"Kickoff 2027 _ projets - {autre}.csv").write_text("clé,titre\nx,Mauvais onglet\n", encoding="utf-8")
        with open(dossier / "Kickoff 2027 _ projets - Projets.csv", "w", encoding="utf-8", newline="") as f:
            csv.writer(f).writerows([["P%03d" % l[0] if l and isinstance(l[0], int) else (l[0] if l else "")] + list(l[1:]) for l in tableau])
        for source in (self.base / "k.xlsx", dossier):
            projets = recuperer.lire_source(source)["Projets"]
            self.assertEqual([(p["numéro"], p["titre"]) for p in projets], [("P001", "Devis & co"), ("P003", "Salon")], source)

    def test_aucun_projet(self):
        (self.base / "vide.json").write_text('{"Projets": [], "Sujets": []}', encoding="utf-8")
        copie, _ = recuperer.recuperer(self.base / "vide.json", None, self.base / "vides")
        _, n, _ = galerie.fabriquer(copie, options("--sortie", str(self.base / "gv")))
        self.assertEqual(n, 0)


class Coherence(unittest.TestCase):
    """Les colonnes et les choix sont écrits à plusieurs endroits : ils doivent rester identiques."""
    gs = (RACINE / "skills/kickoff-preparer/assets/kickoff.gs").read_text(encoding="utf-8")
    regle = (RACINE / "skills/kickoff-atelier/references/ajouter-une-ligne.md").read_text(encoding="utf-8")

    def colonnes(self, onglet):
        return re.findall(r"'([^']+)'", re.search(rf"'{onglet}': \[(.*?)\]", self.gs, re.S).group(1))

    def test_modele_de_la_fiche_resultat(self):
        """Chaque ligne du modèle, en français et en anglais, est reconnue par le script du Sheet."""
        gs = (RACINE / "skills/kickoff-preparer/assets/kickoff.gs").read_text(encoding="utf-8")
        bloc = re.search(r"FICHE_RESULTAT = \{(.*?)\n\};", gs, re.S).group(1)
        fr, en = zip(*[(re.findall(r"'([^']+)'", l.split(":", 1)[1]) * 2)[:2] for l in bloc.strip().splitlines()])
        md = (RACINE / "skills/kickoff-atelier/references/fiches.md").read_text(encoding="utf-8")
        self.assertEqual([x.lower() for x in re.findall(r"<tr><td><b>([^<]+)</b>", md)], list(fr))
        anglais = re.search(r"en anglais : (Result in one line.*?)\. Les choix", md).group(1)
        self.assertEqual([x.lower().strip() for x in anglais.split("·")], list(en))

    def test_colonnes_de_la_regle(self):
        for onglet in ("Projets", "Sujets", "Remontées"):
            ligne = re.search(rf"^\*\*{onglet}\*\* : (.+)$", self.regle, re.M).group(1)
            trouve = re.findall(r"([A-Z]) `([^`]+)`", ligne)
            self.assertEqual([c for _, c in trouve], self.colonnes(onglet))
            self.assertEqual([l for l, _ in trouve], [chr(65 + i) for i in range(len(trouve))])

    def test_choix_de_la_regle(self):
        choix = self.gs[self.gs.index("var CHOIX"):self.gs.index("var PREFIXES")]
        for onglet, colonne, valeurs in re.findall(r"^\| (Projets|Sujets|Remontées), `([^`]+)` \| (.+) \|$", self.regle, re.M):
            bloc = choix[choix.index(f"'{onglet}'"):]
            attendu = re.findall(r"'([^']+)'", re.search(rf"'{colonne}': \[(.*?)\]", bloc, re.S).group(1))
            self.assertEqual(valeurs.split(", "), attendu, f"{onglet}, {colonne}")

    def test_choix_reconnus_par_la_recuperation(self):
        for colonne, officiels in recuperer.CHOIX.items():
            for valeur in officiels:
                self.assertEqual(recuperer.ranger(colonne, valeur), (valeur, True))
        self.assertEqual({c for c, _, _ in galerie.SUITES}, set(recuperer.CHOIX["suite"]))
        self.assertEqual({c for c, _, _ in galerie.GAINS}, set(recuperer.CHOIX["gain"]))

    def test_entetes_des_skills(self):
        for f in (RACINE / "skills").glob("*/SKILL.md"):
            t = f.read_text(encoding="utf-8")
            m = re.match(r'---\nname: ([a-z-]+)\ndescription: "([^"]+)"\n---\n', t)
            self.assertTrue(m, f)
            self.assertEqual(m.group(1), f.parent.name)
            self.assertLessEqual(len(m.group(2)), 1024, f)
            self.assertNotRegex(m.group(2), r"[<>]")

    def test_plugin(self):
        """Le ZIP contient les six skills. Les vrais liens vont dans le ZIP, jamais dans « skills »."""
        with tempfile.TemporaryDirectory() as tmp:
            with zipfile.ZipFile(construire.construire(pathlib.Path(tmp) / "dist", {"sheet_id": "abc"})) as z:
                noms = z.namelist()
                for skill in construire.AVEC_CONFIG:
                    self.assertEqual(json.loads(z.read(f"skills/{skill}/config.json")), {"sheet_id": "abc"})
        self.assertIn(".claude-plugin/plugin.json", noms)
        self.assertEqual(len([n for n in noms if n.endswith("/SKILL.md")]), 6)

    def test_fichiers_communs(self):
        """La règle est la même partout, et la configuration publiée ne contient que le lien du board."""
        aide = "relancer python3 scripts/construire.py"
        regle = (RACINE / "skills" / construire.SOURCE_REGLE / construire.REGLE).read_bytes()
        for f in (RACINE / "skills").rglob("ajouter-une-ligne.md"):
            self.assertEqual(f.read_bytes(), regle, f"{f} : {aide}")
        for f in (RACINE / "skills").glob("*/SKILL.md"):
            if construire.REGLE in f.read_text(encoding="utf-8"):
                self.assertTrue((f.parent / construire.REGLE).exists(), f"{f} : {aide}")
        exemple = construire.EXEMPLE.read_bytes()
        self.assertEqual({v for k, v in json.loads(exemple).items() if k != "board_url"}, {"À_REMPLIR"})
        configs = list((RACINE / "skills").rglob("config.json"))
        self.assertEqual({f.parent.name for f in configs}, set(construire.AVEC_CONFIG))
        for f in configs:
            self.assertEqual(f.read_bytes(), exemple, f"{f} : {aide}")

    def test_zip_public(self):
        """Le ZIP à télécharger correspond au dossier « skills »."""
        def contenu(archive):
            with zipfile.ZipFile(archive) as z:
                return {n: z.read(n) for n in z.namelist()}
        with tempfile.TemporaryDirectory() as tmp:
            neuf = contenu(construire.construire(pathlib.Path(tmp) / "t"))
        self.assertEqual(neuf, contenu(RACINE / "telecharger" / construire.ZIP), "relancer python3 scripts/construire.py")

    def test_modele_app(self):
        """Le modèle d'app est complet, avec des versions fixes et sans fichier de travail."""
        dossier = RACINE / "skills/kickoff-atelier/assets/modele-app"
        self.assertEqual({f.relative_to(dossier).as_posix() for f in dossier.rglob("*") if f.is_file() and f.name != ".DS_Store"},
                         {"package.json", "package-lock.json", "tsconfig.json", "vite.config.ts", "src/base.ts", "src/router.tsx", "src/routes/__root.tsx", "src/routes/index.tsx"})
        paquet, verrou = (json.loads((dossier / f).read_text(encoding="utf-8")) for f in ("package.json", "package-lock.json"))
        for groupe in ("dependencies", "devDependencies"):
            self.assertEqual(paquet[groupe], verrou["packages"][""][groupe])
            for nom, version in paquet[groupe].items():
                self.assertRegex(version, r"^\d+\.\d+\.\d+$", nom)

    def test_installer_node(self):
        """Une seule version de Node, prise sur nodejs.org et vérifiée, pour Mac et Windows."""
        md = (RACINE / "skills/kickoff-atelier/references/installer-node.md").read_text(encoding="utf-8")
        self.assertEqual(len(set(re.findall(r"v\d+\.\d+\.\d+", md))), 1)
        self.assertEqual(len(set(re.findall(r"\b[0-9a-f]{64}\b", md))), 4)
        self.assertEqual(set(re.findall(r"https://([^/\s\"]+)", md)) - {"nodejs.org.", "nodejs.org,"}, {"nodejs.org"})

    def test_marketplace(self):
        m = json.loads((RACINE / ".claude-plugin/marketplace.json").read_text(encoding="utf-8"))
        plugin = RACINE / m["plugins"][0]["source"] / ".claude-plugin/plugin.json"
        self.assertEqual(json.loads(plugin.read_text(encoding="utf-8"))["name"], m["plugins"][0]["name"])


class CodeQR(unittest.TestCase):
    def test_tailles(self):
        self.assertEqual([len(qr.matrice(t)) for t in ("A", "x" * 60, "x" * 150)], [21, 33, 49])

    def test_trop_long(self):
        with self.assertRaises(ValueError):
            qr.matrice("x" * 300)


if __name__ == "__main__":
    unittest.main()
