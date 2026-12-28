// Board FigJam : pose les sujets du Google Sheet dans la bonne table, avec leur numéro.
// À exécuter avec l'outil Figma « use_figma ». Remplacer la ligne SUJETS par les vraies données.
// Relançable : un numéro déjà présent sur le board n'est jamais posé deux fois ni réécrit.
const SUJETS = /*DONNEES*/[]/*FIN*/;
// Exemple : [{ numero: 'S001', titre: 'Comptes rendus refaits à la main', prenom: 'Camille', table: 1, type: 'irritant' }]

const BRANCHES_MAX = 8, LONGUEUR_MAX = 44;
const zones = {};
for (const n of figma.currentPage.children) if (n.type === 'SECTION' && /^Table \d+$/.test(n.name)) zones[n.name.slice(6)] = n;
const texteDe = c => c.type === 'TEXT' ? c.characters : c.type === 'STICKY' ? c.text.characters : '';
async function ecrire(cible, texte) {
  const t = cible.type === 'TEXT' ? cible : cible.text;
  const polices = t.characters.length ? t.getRangeAllFontNames(0, t.characters.length) : [t.fontName];
  for (const p of polices) await figma.loadFontAsync(p);
  t.characters = texte;
}
const court = t => { const s = String(t || 'Sans titre').replace(/\s+/g, ' ').trim(); return s.length > LONGUEUR_MAX ? s.slice(0, LONGUEUR_MAX - 1).trim() + '…' : s; };

if (!SUJETS.length) throw new Error('SUJETS est vide : remplacer la ligne DONNEES.');
const deja = new Set();
for (const z of Object.values(zones)) for (const c of z.children) { const m = texteDe(c).match(/^S\d{3,}/); if (m) deja.add(m[0]); }

const bilan = { poses: [], deja_presents: [], non_places: [], mutatedNodeIds: [] };
for (const s of SUJETS) {
  if (!/^S\d{3,}$/.test(s.numero || '')) { bilan.non_places.push({ numero: s.numero || '?', raison: 'numéro absent' }); continue; }
  if (deja.has(s.numero)) { bilan.deja_presents.push(s.numero); continue; }
  const zone = zones[String(s.table || '').replace(/\D/g, '')];
  if (!zone) { bilan.non_places.push({ numero: s.numero, raison: s.table ? `table ${s.table} absente du board` : 'table inconnue' }); continue; }

  const libelle = `${s.numero}  ${court(s.titre)}${s.prenom ? ` (${s.prenom})` : ''}`;
  const branches = zone.children.filter(c => c.type === 'TEXT' && /^(S\d{3,}|S···|Nouveau sujet)/.test(c.characters));
  const libre = branches.find(c => /^S···/.test(c.characters));
  const invitation = branches.filter(c => /^Nouveau sujet/.test(c.characters));
  let cible = null, forme = 'branche';
  if (libre) cible = libre;                                             // 1. une branche vide du modèle
  else if (branches.length < BRANCHES_MAX && branches.length) cible = branches[branches.length - 1].clone(); // 2. une nouvelle branche
  else if (invitation.length > 1) cible = invitation[0];                // 3. on garde toujours une invitation à écrire
  else {                                                                // 4. un post-it vide de la bonne couleur
    const mot = /opportunit/i.test(s.type || '') ? 'Opportunité' : 'Irritant';
    const vides = zone.children.filter(c => c.type === 'STICKY' && /:\s*…\s*$/.test(c.text.characters));
    cible = vides.find(c => c.text.characters.startsWith(mot)) || vides[0] || null;
    forme = 'post-it';
  }
  if (!cible) { bilan.non_places.push({ numero: s.numero, raison: `table ${s.table} pleine` }); continue; }
  await ecrire(cible, libelle);
  cible.name = libelle.slice(0, 60);
  deja.add(s.numero);
  bilan.poses.push({ numero: s.numero, table: s.table, forme });
  bilan.mutatedNodeIds.push(cible.id);
}
return bilan;
