#!/usr/bin/env python3
"""Fabrique la galerie du kickoff : une seule page HTML, qui s'ouvre sans connexion.

    python3 galerie.py copies --sortie galerie [--pdf] [--lien URL] [--revue P003,P011] [--masquer P020]

copies    le dossier des copies (la dernière est utilisée), ou une copie précise
--pdf     fabrique aussi galerie.pdf, avec Google Chrome
--lien    lien vers la galerie partagée : ajoute un QR code et une page « qr.html » à projeter
--revue   projets montrés en clôture, dans l'ordre. Par défaut : les coups de cœur d'accord pour la clôture

Chaque version est gardée dans galerie/versions/. Si la nouvelle page échoue, l'ancienne reste en place.
"""
import argparse, base64, datetime, html, json, os, pathlib, re, shutil, subprocess, sys, tempfile

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import qr

GAINS = [("temps", "Gagner du temps", "⏱️"), ("mieux", "Mieux faire", "✨"), ("nouveau", "Faire du nouveau", "🚀")]
SUITES = [("je l’utilise dès demain", "Utilisé dès demain", "✅"), ("à améliorer", "À améliorer", "🔧"),
          ("à partager", "À partager", "📣"), ("on arrête", "On arrête", "🛑")]
ETATS = {"marche": "Marche", "en partie": "Marche en partie", "bloqué": "Bloqué, et compris"}
TYPES_MIME = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif",
              ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm",
              ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".wav": "audio/wav", ".ogg": "audio/ogg"}

e = lambda t: html.escape(str(t or ""), quote=True)
A_COMPLETER = '<span class="vide">à compléter</span>'


def lien_sur(url):
    return url if re.match(r"https://", str(url or "")) else ""


def en_ligne(copie, media):
    f = copie / media["fichier"]
    return f"data:{TYPES_MIME[f.suffix.lower()]};base64,{base64.b64encode(f.read_bytes()).decode()}"


def image(copie, p, classe):
    for m in p.get("medias", []):
        if m["genre"] == "image":
            return f'<div class="{classe}"><img src="{en_ligne(copie, m)}" alt="Capture du projet {e(p["titre"] or p["numéro"])}"></div>'
    autre = next((m["genre"] for m in p.get("medias", [])), None)
    texte = f"{autre} dans la fiche" if autre else "capture à compléter"
    return f'<div class="{classe} sans-image"><b>{e(p["numéro"])}</b><span>{e(texte)}</span></div>'


def libelle(liste, valeur):
    return next((f"{emoji} {nom}" for cle, nom, emoji in liste if cle == valeur), "")


def avant_apres(p):
    texte = p.get("avant → après", "")
    morceaux = re.split(r"\s*(?:→|->|=>)\s*", texte, maxsplit=1)
    if len(morceaux) == 2 and all(morceaux):
        return f'<span class="avant">{e(morceaux[0])}</span><span class="fleche">→</span><span class="apres">{e(morceaux[1])}</span>'
    return f'<span class="apres">{e(texte)}</span>' if texte else ""


def carte(copie, p):
    gain, aa = libelle(GAINS, p.get("gain")), avant_apres(p)
    return f"""<article class="carte" data-gain="{e(p.get('gain'))}" data-table="{e(p.get('table'))}" data-projet="{e(p['numéro'])}">
{image(copie, p, "photo")}
<div class="corps"><p class="etiquette">{e(p['numéro'])} · Table {e(p.get('table') or '?')}</p>
<h3><button type="button" class="ouvrir">{e(p.get('titre')) or 'Titre ' + A_COMPLETER}</button></h3>
<p class="phrase">{e(p.get('phrase de résultat')) or 'Résultat ' + A_COMPLETER}</p>
<p class="gain">{e(gain) or 'Gain ' + A_COMPLETER}{'<br>' + aa if aa else ''}</p>
<p class="pied">{e(p.get('binôme')) or 'Binôme ' + A_COMPLETER}</p></div></article>"""


def detail(copie, p):
    champs = [("État", ETATS.get(p.get("état"), "")), ("Type", p.get("type")), ("Gain", libelle(GAINS, p.get("gain"))),
              ("Retour du testeur", p.get("retour du testeur")), ("Pour l'utiliser en vrai", p.get("retour du groupe")),
              ("Suite", libelle(SUITES, p.get("suite"))), ("Responsable", p.get("responsable")), ("Première action", p.get("première action"))]
    autres = ""
    for m in p.get("medias", []):
        if m["genre"] in ("vidéo", "son"):
            balise = "video" if m["genre"] == "vidéo" else "audio"
            autres += f'<{balise} controls preload="metadata" src="{en_ligne(copie, m)}"></{balise}>'
    liens = "".join(f'<a href="{e(lien_sur(p.get(c)))}" target="_blank" rel="noopener">{nom}</a>'
                    for c, nom in (("prototype", "Ouvrir le prototype"), ("fiche résultat", "Lire la fiche résultat"), ("fiche sujet", "Fiche sujet"), ("dossier", "Dossier du projet")) if lien_sur(p.get(c)))
    mot = re.sub(r"\s*\(d.accord pour la cl[oô]ture\)", "", p.get("coup de cœur", ""), flags=re.I)
    coeur = f'<p class="coeur">❤️ {e(mot)}</p>' if mot else ""
    aa = avant_apres(p)
    # L'image n'est écrite qu'une fois dans la page : le détail reprend celle de la carte.
    a_image = any(m["genre"] == "image" for m in p.get("medias", []))
    grande = f'<div class="grande"><img data-de="{e(p["numéro"])}" alt="Capture du projet"></div>' if a_image else image(copie, p, "grande")
    return f"""<section class="detail" id="d-{e(p['numéro'])}">{grande}<div>
<p class="etiquette">{e(p['numéro'])} · Table {e(p.get('table') or '?')} · {e(p.get('binôme')) or 'binôme à compléter'}{' · appui R&amp;D ' + e(p['appui R&D']) if p.get('appui R&D') else ''}</p>
<h2>{e(p.get('titre')) or 'Titre à compléter'}</h2><p class="phrase">{e(p.get('phrase de résultat')) or 'Résultat à compléter'}</p>
{f'<p class="mesure">{aa}</p>' if aa else ''}{coeur}<dl>{''.join(f'<div><dt>{e(n)}</dt><dd>{e(v)}</dd></div>' for n, v in champs if v)}</dl>{autres}<p class="liens">{liens}</p></div></section>"""


def barres(titre, liste, projets, cle):
    comptes = [(f"{emoji} {nom}", sum(p.get(cle) == c for p in projets)) for c, nom, emoji in liste]
    vides = sum(not p.get(cle) for p in projets)
    if vides:
        comptes.append(("À compléter", vides))
    maxi = max([n for _, n in comptes] + [1])
    lignes = "".join(f'<li{" class=manque" if nom == "À compléter" else ""}><span>{e(nom)}</span><i style="--l:{n / maxi * 100:.0f}%"></i><b>{n}</b></li>' for nom, n in comptes)
    return f'<div class="bloc"><h3>{e(titre)}</h3><ul class="barres">{lignes}</ul></div>'


def liste_remontees(remontees, genre, titre, avec_prenom=False):
    vus, items = set(), []
    for r in remontees:
        if r.get("type") == genre and r.get("contenu") and r["contenu"].lower() not in vus:
            vus.add(r["contenu"].lower())
            qui = f'<b>{e(r["prénom"])}</b> : ' if avec_prenom and r.get("prénom") else ""
            items.append(f"<li>{qui}{e(r['contenu'])}</li>")
    return f'<div class="bloc"><h3>{e(titre)} <small>{len(items)}</small></h3><ul class="liste">{"".join(items)}</ul></div>' if items else ""


def pluriel(n, mot, pluriel_=None):
    return mot if n < 2 else (pluriel_ or mot + "s")


def page(copie, d, args):
    masques = set(args.masquer)
    projets = [p for p in d["projets"] if p["numéro"] not in masques]
    par_numero = {p["numéro"]: p for p in projets}
    revue = [par_numero[n] for n in args.revue if n in par_numero] if args.revue else \
        [p for p in projets if "d'accord pour la cl" in p.get("coup de cœur", "").replace("’", "'").lower()][:3]
    sujets, remontees = d["sujets"], d["remontees"]
    # Une ligne créée mais jamais remplie s'affiche, sans compter comme prototype.
    nb = sum(bool(p.get("phrase de résultat") or p.get("état") or p.get("medias")) for p in projets)
    restants = [s for s in sujets if not s["choisi"] and s["titre"]]
    restants.sort(key=lambda s: -int(re.sub(r"\D", "", s.get("votes") or "") or 0))
    tuiles = [(len(sujets), pluriel(len(sujets), "sujet proposé", "sujets proposés")), (nb, pluriel(nb, "prototype")),
              (sum(p.get("état") in ("marche", "en partie") for p in projets), "marchent, au moins en partie"),
              (sum(p.get("suite") == SUITES[0][0] for p in projets), "utilisés dès demain")]
    tables = sorted({p["table"] for p in projets if p.get("table")}, key=int)
    filtres = '<button type="button" class="actif" data-filtre="">Tous</button>' + "".join(
        f'<button type="button" data-filtre="gain:{e(c)}">{emoji} {e(nom)}</button>' for c, nom, emoji in GAINS if any(p.get("gain") == c for p in projets))
    choix_table = '<label>Table <select id="table"><option value="">toutes</option>' + "".join(f"<option>{e(t)}</option>" for t in tables) + "</select></label>"
    ordre = {t: i for i, t in enumerate(["marche", "en partie", "bloqué", ""])}
    projets.sort(key=lambda p: (ordre.get(p.get("état", ""), 3), len(p.get("manques", [])), p["numéro"]))
    quand = datetime.datetime.fromisoformat(d["copie_le"])
    code = f'<figure class="qr">{qr.svg(args.lien, 150)}<figcaption>À voir sur votre téléphone</figcaption></figure>' if args.lien else ""
    blocs_suite = "".join([
        liste_remontees(remontees, "accès manquant", "Accès à ouvrir"), liste_remontees(remontees, "question", "Questions à traiter"),
        liste_remontees(remontees, "astuce", "Astuces à garder"), liste_remontees(remontees, "apprentissage", "Ce qu'on a appris"),
        liste_remontees(remontees, "envie d’aider", "Envie d'aider", True)])
    reste = "".join(f"<li>{e(s['titre'])}</li>" for s in restants)
    return f"""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>{e(args.titre)}</title><style>{CSS}</style></head><body>
<header><div><p class="etiquette">Kickoff 2027 · Ateliers IA · 14 janvier</p><h1>{e(args.titre)}</h1>
<p class="intro">Partis d'un irritant ou d'une envie, {f"{d['nb_participants']} personnes ont" if d.get('nb_participants') else "les équipes ont"} construit {nb} {pluriel(nb, 'prototype')} en une journée.</p></div>{code}</header>
<main><section><h2>En chiffres</h2><div class="tuiles">{''.join(f'<div class="tuile"><b>{n}</b><span>{e(t)}</span></div>' for n, t in tuiles)}</div>
<div class="deux">{barres("Ce que ça apporte", GAINS, projets, "gain")}{barres("Ce qu'on en fait", SUITES, projets, "suite")}</div></section>
{f'<section><h2>Coups de cœur</h2><div class="grille revue">{"".join(carte(copie, p) for p in revue)}</div></section>' if revue else ''}
<section><h2>Tous les prototypes</h2><div class="filtres">{filtres}{choix_table}</div>
<div class="grille" id="tous">{''.join(carte(copie, p) for p in projets) or '<p>Aucun projet enregistré pour le moment.</p>'}</div></section>
<section><h2>La suite</h2><div class="deux">{blocs_suite}</div>
{f'<details{" open" if len(restants) <= 12 else ""}><summary>Les {len(restants)} sujets qui restent à traiter</summary><ul class="liste colonnes">{reste}</ul></details>' if restants else ''}</section></main>
<footer>Données du {quand:%d/%m/%Y à %H:%M}. Réservé à Trinnov.</footer>
<dialog id="fenetre" aria-label="Détail du projet"><nav><button type="button" id="avant" aria-label="Projet précédent">←</button><button type="button" id="apres" aria-label="Projet suivant">→</button><button type="button" id="fermer" aria-label="Fermer">✕</button></nav><div id="contenu"></div></dialog>
<div hidden id="details">{''.join(detail(copie, p) for p in projets)}</div><script>{JS}</script></body></html>"""


CSS = """
:root{--encre:#14192b;--doux:#5a6178;--fond:#f6f7fb;--carte:#fff;--trait:#e2e5ef;--accent:#2f5bea;--pale:#e9eeff}
*{box-sizing:border-box}body{margin:0;background:var(--fond);color:var(--encre);font:18px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
header{background:#14192b;color:#fff;padding:56px max(5vw,24px) 48px;display:flex;gap:40px;justify-content:space-between;align-items:center}
h1{font-size:clamp(34px,4.6vw,68px);line-height:1.05;margin:.15em 0 .3em;letter-spacing:-.02em;text-wrap:balance}
header .intro{font-size:clamp(18px,1.6vw,26px);max-width:44ch;margin:0;color:#cdd4ea}header .etiquette{color:#9fb2ff}
.qr{margin:0;text-align:center;font-size:14px;color:#cdd4ea;flex:none}.qr svg{display:block;border-radius:12px;margin:0 auto 8px}
main{padding:16px max(5vw,24px) 40px;max-width:1800px;margin:auto}h2{font-size:clamp(26px,2.4vw,40px);letter-spacing:-.01em;margin:48px 0 18px}
h3{margin:0 0 8px;font-size:20px;line-height:1.25}.etiquette{margin:0;font-size:14px;font-weight:600;color:var(--doux)}
.tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px}.tuile,.bloc,.carte,details{background:var(--carte);border:1px solid var(--trait);border-radius:16px}
.tuile{padding:22px 24px}.tuile b{display:block;font-size:clamp(44px,4.4vw,72px);line-height:1;letter-spacing:-.03em}.tuile span{color:var(--doux)}
.deux{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:16px;margin-top:16px}.bloc{padding:22px 24px}.bloc small{color:var(--doux);font-weight:400}
.barres{list-style:none;margin:0;padding:0;display:grid;gap:10px}.barres li{display:grid;grid-template-columns:minmax(130px,13em) 1fr 2em;gap:12px;align-items:center;font-size:17px}
.barres i{height:14px;border-radius:0 4px 4px 0;background:var(--accent);width:var(--l);min-width:2px}.barres b{text-align:right}.barres .manque i{background:#b4bacb}
.liste{margin:0;padding-left:1.1em;overflow-wrap:anywhere}.liste li{margin:.3em 0}.colonnes{columns:3 280px;column-gap:40px;padding-top:12px}
details{padding:18px 24px;margin-top:16px}summary{cursor:pointer;font-weight:600}
.grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:20px}.revue{grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))}
.carte{overflow:hidden;display:flex;flex-direction:column;position:relative;transition:box-shadow .15s}.carte:hover{box-shadow:0 10px 30px #14192b1f}
.photo{aspect-ratio:16/10;position:relative;overflow:hidden;background:var(--pale);border-bottom:1px solid var(--trait)}.revue .photo{aspect-ratio:2/1}.photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.sans-image{display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--accent)}.sans-image b{font-size:44px;line-height:1.1}.sans-image span{color:var(--doux);font-size:15px}
.corps{padding:18px 20px 20px;display:flex;flex-direction:column;gap:8px;flex:1;overflow-wrap:anywhere}.corps p{margin:0}
.ouvrir{all:unset;cursor:pointer;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ouvrir::after{content:"";position:absolute;inset:0;border-radius:16px}.ouvrir:focus-visible::after{outline:3px solid var(--accent);outline-offset:-3px}
.carte .phrase{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.gain{font-size:16px;color:var(--doux)}.apres{font-weight:700;color:var(--encre)}.fleche{margin:0 .4em}
.pied{margin-top:auto!important;padding-top:8px;font-size:15px;color:var(--doux)}.vide{color:#8a4b00;background:#fff1dc;border-radius:6px;padding:0 .4em}
.filtres{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:18px}.filtres button,.filtres select{font:inherit;font-size:16px;border:1px solid var(--trait);background:#fff;color:inherit;border-radius:999px;padding:8px 16px;cursor:pointer}
.filtres .actif{background:var(--encre);color:#fff;border-color:var(--encre)}.filtres label{margin-left:auto;font-size:16px;color:var(--doux)}
dialog{width:min(1500px,96vw);height:min(900px,94vh);max-width:none;max-height:none;border:0;border-radius:20px;padding:0;color:inherit;overflow:auto}dialog::backdrop{background:#14192bcc}
dialog nav{position:sticky;top:0;display:flex;align-items:flex-start;justify-content:flex-end;gap:8px;padding:0 14px;z-index:1;height:0}dialog nav button{margin-top:14px;font:inherit;font-size:20px;width:46px;height:46px;border-radius:50%;border:1px solid var(--trait);background:#fff;color:inherit;cursor:pointer;flex:none}
#contenu{height:100%}.detail{display:grid;grid-template-columns:1.25fr 1fr;min-height:100%;font-size:20px}.detail>div:last-child{padding:76px 40px 36px;overflow-wrap:anywhere}.detail h2{margin:.2em 0;font-size:clamp(28px,2.6vw,44px);line-height:1.1}
.grande{background:var(--pale);display:flex;align-items:center;justify-content:center;padding:24px}.grande img{max-width:100%;max-height:82vh;border-radius:10px;box-shadow:0 6px 24px #14192b26}.grande.sans-image b{font-size:96px}
.mesure{font-size:clamp(24px,2.2vw,38px);line-height:1.2;margin:.5em 0}.mesure .apres{color:var(--accent)}.coeur{background:#fff0f2;border-radius:12px;padding:12px 16px}
dl{margin:20px 0;display:grid;gap:10px}dl div{display:grid;grid-template-columns:9.5em 1fr;gap:12px}dt{color:var(--doux)}dd{margin:0;font-weight:500}video,audio{width:100%;border-radius:10px;margin-top:8px}
.liens{display:flex;flex-wrap:wrap;gap:16px;font-size:18px}.liens a{color:var(--accent)}footer{padding:24px max(5vw,24px) 40px;color:var(--doux);font-size:15px}[hidden]{display:none!important}
@media(max-width:800px){header{flex-direction:column;align-items:flex-start;padding-top:36px}.detail{grid-template-columns:1fr}.detail>div:last-child{padding:24px}.grande{padding-top:72px}.filtres label{margin-left:0}dl div{grid-template-columns:1fr;gap:0}}
@media print{@page{size:A3 landscape;margin:10mm}body{font-size:13px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.filtres,dialog{display:none!important}header{padding:28px;flex-direction:row;align-items:center}main{padding:0;max-width:none}.grille{grid-template-columns:repeat(4,1fr);gap:12px}.revue{grid-template-columns:repeat(3,1fr)}.carte,.bloc,.tuile{break-inside:avoid}h2{break-after:avoid;margin:26px 0 12px}h3{font-size:15px}.corps{padding:12px 14px}.gain,.pied,.barres li{font-size:12px}}
"""

JS = """
(function(){var f=document.getElementById('fenetre'),c=document.getElementById('contenu'),d=document.getElementById('details'),cartes=[].slice.call(document.querySelectorAll('.carte')),
liste=[],place=0,gain='',table='';
function montrer(i){if(!liste.length)return;place=(i+liste.length)%liste.length;var s=document.getElementById('d-'+liste[place]);if(!s)return;c.innerHTML='';var x=s.cloneNode(true);x.removeAttribute('id');var im=x.querySelector('[data-de]'),o=im&&document.querySelector('.carte[data-projet="'+im.dataset.de+'"] img');if(o)im.src=o.src;c.appendChild(x);f.scrollTop=0;if(!f.open)f.showModal();}
function voisins(carte){return [].slice.call(carte.parentNode.querySelectorAll('.carte')).filter(function(x){return !x.hidden}).map(function(x){return x.dataset.projet});}
cartes.forEach(function(k){k.querySelector('.ouvrir').addEventListener('click',function(){liste=voisins(k);montrer(liste.indexOf(k.dataset.projet));});});
document.getElementById('avant').onclick=function(){montrer(place-1)};document.getElementById('apres').onclick=function(){montrer(place+1)};document.getElementById('fermer').onclick=function(){f.close()};
f.addEventListener('close',function(){c.innerHTML=''});f.addEventListener('click',function(ev){if(ev.target===f)f.close()});
document.addEventListener('keydown',function(ev){if(!f.open)return;if(ev.key==='ArrowRight')montrer(place+1);if(ev.key==='ArrowLeft')montrer(place-1);});
function filtrer(){[].forEach.call(document.querySelectorAll('#tous .carte'),function(k){k.hidden=(gain&&k.dataset.gain!==gain)||(table&&k.dataset.table!==table);});}
[].forEach.call(document.querySelectorAll('[data-filtre]'),function(b){b.onclick=function(){gain=b.dataset.filtre.replace('gain:','');[].forEach.call(document.querySelectorAll('[data-filtre]'),function(x){x.classList.toggle('actif',x===b)});filtrer();};});
var t=document.getElementById('table');if(t)t.onchange=function(){table=t.value;filtrer();};})();
"""


def derniere_copie(chemin):
    chemin = pathlib.Path(chemin)
    if (chemin / "donnees.json").exists() and (chemin / "medias").is_dir():
        return chemin
    copies = sorted(d for d in chemin.iterdir() if d.is_dir() and not d.name.startswith(".") and (d / "donnees.json").exists())
    if not copies:
        raise SystemExit(f"Aucune copie dans {chemin}. Lancer d'abord recuperer.py.")
    return copies[-1]


def chrome():
    for c in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "google-chrome", "chromium", "chrome",
              r"C:\Program Files\Google\Chrome\Application\chrome.exe"):
        if shutil.which(c) or pathlib.Path(c).exists():
            return c
    return None


def en_pdf(source, cible):
    navigateur = chrome()
    if not navigateur:
        print("PDF non fabriqué : Google Chrome est introuvable.", file=sys.stderr)
        return False
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profil:
        provisoire = pathlib.Path(profil) / "galerie.pdf"
        processus = subprocess.Popen([navigateur, "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={profil}/profil",
                                      "--no-pdf-header-footer", f"--print-to-pdf={provisoire}", source.resolve().as_uri()],
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            processus.wait(timeout=90)
        except subprocess.TimeoutExpired:      # Chrome écrit parfois le fichier sans se fermer
            processus.kill()
            processus.wait()
        if not provisoire.exists() or provisoire.stat().st_size < 1000:
            print("PDF non fabriqué : Chrome n'a pas répondu. La page HTML reste utilisable.", file=sys.stderr)
            return False
        reecrire(cible, provisoire.read_bytes())
    return True


def reecrire(cible, contenu):
    """Réécrit le même fichier, sans le remplacer : son lien Google Drive reste le même."""
    with open(cible, "r+b" if cible.exists() else "wb") as f:
        f.write(contenu)
        f.truncate()


def fabriquer(copies, args):
    copie = derniere_copie(copies)
    d = json.loads((copie / "donnees.json").read_text(encoding="utf-8"))
    sortie = pathlib.Path(args.sortie)
    (sortie / "versions").mkdir(parents=True, exist_ok=True)
    texte = page(copie, d, args)
    attendus = len([p for p in d["projets"] if p["numéro"] not in set(args.masquer)])
    if texte.count('<section class="detail"') != attendus or not texte.endswith("</html>"):
        raise RuntimeError("La page fabriquée est incomplète.")
    version = sortie / "versions" / f"galerie-{copie.name}.html"
    version.write_text(texte, encoding="utf-8")
    reecrire(sortie / "galerie.html", texte.encode("utf-8"))
    if args.lien:
        (sortie / "qr.html").write_text(f"""<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>La galerie</title>
<body style="margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;font:28px system-ui;background:#fff;color:#14192b">
<h1 style="margin:0 0 24px">Tous les projets sont ici</h1>{qr.svg(args.lien, 520)}<p style="max-width:90vw;overflow-wrap:anywhere;font-size:20px">{e(args.lien)}</p></body></html>""", encoding="utf-8")
    pdf = en_pdf(sortie / "galerie.html", sortie / "galerie.pdf") if args.pdf else None
    return sortie / "galerie.html", len(d["projets"]), pdf


def arguments(a):
    liste = lambda t: [x.strip().upper() for x in t.split(",") if x.strip()]
    a.add_argument("--sortie", default="galerie")
    a.add_argument("--titre", default="Ce qu'on a construit aujourd'hui")
    a.add_argument("--pdf", action="store_true")
    a.add_argument("--lien", default="")
    a.add_argument("--revue", type=liste, default=[])
    a.add_argument("--masquer", type=liste, default=[])
    return a


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("copies")
    args = arguments(a).parse_args()
    chemin, n, pdf = fabriquer(args.copies, args)
    print(f"Galerie : {chemin} ({n} projets, {os.path.getsize(chemin) / 1048576:.1f} Mo)" + (" · PDF prêt" if pdf else ""))
