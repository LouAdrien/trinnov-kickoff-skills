#!/usr/bin/env python3
"""Récupère les données et refait la galerie toutes les 10 minutes. Ctrl+C pour arrêter.

    python3 boucle.py SOURCE --projets DOSSIER --travail ~/kickoff [--publier DOSSIER_DRIVE] [--pdf] [--lien URL] [--une-fois]

--travail   dossier local où sont gardées toutes les copies et toutes les versions
--publier   dossier « Galerie » du Drive : galerie.html et galerie.pdf y sont réécrits sur place (même lien)
Une erreur n'arrête pas la boucle : la dernière bonne galerie reste en place.
"""
import argparse, datetime, pathlib, sys, time

ICI = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(ICI), str(ICI.parents[1] / "kickoff-recuperer" / "scripts")]
import galerie
try:
    from recuperer import recuperer
except ImportError:
    sys.exit("La skill kickoff-recuperer doit être installée à côté de kickoff-galerie.")


def tour(args):
    travail = pathlib.Path(args.travail).expanduser()
    args.sortie = str(travail / "galerie")
    dossier, copie = recuperer(args.source, args.projets, travail / "copies")
    chemin, n, pdf = galerie.fabriquer(dossier, args)
    if args.publier:
        cible = pathlib.Path(args.publier).expanduser()
        for nom in ["galerie.html"] + (["galerie.pdf"] if pdf else []):
            galerie.reecrire(cible / nom, (travail / "galerie" / nom).read_bytes())
    a_corriger = [c for c in copie["controles"] if c["niveau"] == "à corriger"]
    incomplets = [p["numéro"] for p in copie["projets"] if p["manques"]]
    print(f"{datetime.datetime.now():%H:%M} · {n} projets · {len(a_corriger)} à corriger · incomplets : {', '.join(incomplets) or 'aucun'}", flush=True)
    for c in a_corriger:
        print(f"        {c['projet']} : {c['point']}", flush=True)
    return chemin


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("source")
    a.add_argument("--projets")
    a.add_argument("--travail", required=True)
    a.add_argument("--publier")
    a.add_argument("--minutes", type=float, default=10)
    a.add_argument("--une-fois", action="store_true")
    args = galerie.arguments(a).parse_args()
    while True:
        try:
            tour(args)
        except KeyboardInterrupt:
            break
        except (Exception, SystemExit) as err:
            print(f"{datetime.datetime.now():%H:%M} · ÉCHEC, la galerie précédente reste en place : {err}", flush=True)
            if args.une_fois:
                sys.exit(1)
        if args.une_fois:
            break
        try:
            time.sleep(args.minutes * 60)
        except KeyboardInterrupt:
            break
