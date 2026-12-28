// Board FigJam : une zone par table, avec le nom, l'animateur, la langue et les participants.
// À exécuter avec l'outil Figma « use_figma ». Remplacer la ligne TABLES par les vraies données.
// Relançable : met à jour les zones existantes, crée les manquantes, ne touche pas aux sujets.
const TABLES = /*DONNEES*/[]/*FIN*/;
// Exemple : [{ numero: 1, nom: 'Grave', animateur: 'Prénom', langue: 'français',
//              participants: [{ prenom: 'Camille', equipe: 'Support', role: 'participant' }] }]

const FONDS = ['#F5FBFF', '#F8F5FF', '#FFF7F0', '#F1FEFD'];
const ACCENTS = ['#3DADFF', '#874FFF', '#FF9E42', '#5AD8CC'];
const NOMS = ['Grave', 'Médium', 'Aigu', 'Surround', 'Stéréo', 'Basse', 'Écho', 'Réverb'];
const PAS_X = 2880, PAS_Y = 1660;

const plein = h => [{ type: 'SOLID', color: { r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 } }];
const zones = () => figma.currentPage.children.filter(n => n.type === 'SECTION' && /^Table \d+$/.test(n.name));
const numero = s => Number(s.name.slice(6));
async function ecrire(cible, texte) {
  const t = cible.type === 'TEXT' ? cible : cible.text;
  if (t.characters === texte) return;
  const polices = t.characters.length ? t.getRangeAllFontNames(0, t.characters.length) : [t.fontName];
  for (const p of polices) await figma.loadFontAsync(p);
  t.characters = texte;
}

if (!TABLES.length) throw new Error('TABLES est vide : remplacer la ligne DONNEES.');
if (!zones().length) throw new Error('Aucune zone « Table N » sur cette page : le modèle est introuvable.');
const origine = zones().find(s => numero(s) === 1) || zones()[0];
const x0 = origine.x, y0 = origine.y;
const accueil = figma.currentPage.children.find(n => n.type === 'SECTION' && n.name === 'Accueil');
const bilan = [];

for (const table of [...TABLES].sort((a, b) => a.numero - b.numero)) {
  const n = table.numero, i = n - 1, nom = table.nom || NOMS[i % NOMS.length], alertes = [];
  let zone = zones().find(s => numero(s) === n), creee = false;
  if (!zone) {
    zone = zones().sort((a, b) => numero(b) - numero(a))[0].clone();
    zone.name = `Table ${n}`;
    zone.x = x0 + PAS_X * (i % 2); zone.y = y0 + PAS_Y * Math.floor(i / 2);
    zone.fills = plein(FONDS[i % FONDS.length]);
    for (const c of zone.children) if (/^Accent/.test(c.name)) c.fills = plein(ACCENTS[i % ACCENTS.length]);
    // La copie ne doit pas garder les sujets d'une autre table.
    const sujets = zone.children.filter(c => c.type === 'TEXT' && /^S\d{3,}/.test(c.characters));
    for (const s of sujets) await ecrire(s, 'S···  Sujet du formulaire (prénom)');
    creee = true;
  }
  const trouver = nomCalque => zone.children.find(c => c.name === nomCalque);
  const racine = zone.children.find(c => c.type === 'TEXT' && /^Table \d+$/.test(c.characters));
  for (const [cible, texte] of [
    [trouver('Accent numero'), String(n)],
    [trouver('Nom table'), `Table ${n} : ${nom}`],
    [trouver('Infos table'), `Animateur : ${table.animateur || 'à compléter'}\nLangue : ${table.langue || 'français'}`],
    [racine, `Table ${n}`],
  ]) { if (cible) await ecrire(cible, texte); else alertes.push('calque du modèle introuvable'); }

  const appui = p => /r&d/i.test(p.role || '');
  const gens = (table.participants || []).filter(p => !/animateur/i.test(p.role || '')).sort((a, b) => appui(a) - appui(b));
  for (let k = 1; k <= 8; k++) {
    const pastille = trouver(`Participant ${k}`), p = gens[k - 1];
    if (!pastille) { alertes.push(`Participant ${k} introuvable`); continue; }
    pastille.visible = !!p;
    if (!p) continue;
    const texte = `${p.prenom} · ${appui(p) ? 'appui R&D' : p.equipe || 'équipe ?'}`;
    await ecrire(pastille, texte.length > 26 ? texte.slice(0, 25) + '…' : texte);
    pastille.fills = plein(appui(p) ? '#DCCCFF' : '#FFFFFF');
    pastille.strokes = plein(appui(p) ? '#874FFF' : '#B3B3B3');
  }
  if (gens.length > 8) alertes.push(`${gens.length} personnes pour 8 places : ${gens.slice(8).map(p => p.prenom).join(', ')} à ajouter à la main`);

  if (accueil) {
    let lien = accueil.children.find(c => c.type === 'TEXT' && new RegExp(`^Aller à la table ${n} `).test(c.characters));
    if (!lien) {
      const modele = accueil.children.find(c => c.type === 'TEXT' && /^Aller à la table/.test(c.characters));
      if (modele) { lien = modele.clone(); accueil.appendChild(lien); lien.x = 64 + 1000 * (i % 4); lien.y = modele.y + 64 * Math.floor(i / 4); }
    }
    if (lien) {
      await ecrire(lien, `Aller à la table ${n} : ${nom}`);
      lien.name = lien.characters;
      lien.setRangeHyperlink(0, lien.characters.length, { type: 'NODE', value: zone.id });
    }
  }
  bilan.push({ table: n, nom, zone: zone.id, lien: `node-id=${zone.id.replace(':', '-')}`, creee, participants: Math.min(gens.length, 8), alertes });
}
return { bilan, mutatedNodeIds: bilan.map(b => b.zone) };
