// Board FigJam : lit les sujets, les ajouts et les votes de chaque table. Ne modifie rien.
// À exécuter avec l'outil Figma « use_figma », une fois, après la séance (ou à 11 h 50 pour une seule table).
const TABLE = /*DONNEES*/null/*FIN*/; // null : toutes les tables ; 3 : la table 3 seulement
const RAYON = 90; // un tampon compte pour le sujet le plus proche, à moins de 90 px

const boite = n => { const m = n.absoluteTransform; return { x: m[0][2], y: m[1][2], w: n.width || 0, h: n.height || 0 }; };
const distance = (p, b) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h));
const modele = t => !t.trim() || /^(S···|Nouveau sujet\s*:|Table \d+$)/.test(t) || /:\s*…\s*$/.test(t);

const tampons = figma.currentPage.findAllWithCriteria({ types: ['STAMP'] })
  .map(n => { const b = boite(n); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; });
const resultat = [];
for (const zone of figma.currentPage.children) {
  if (zone.type !== 'SECTION' || !/^Table \d+$/.test(zone.name)) continue;
  const table = Number(zone.name.slice(6));
  if (TABLE && table !== TABLE) continue;
  const fond = zone.children.find(c => c.name === 'Fond sujets');
  const dansFond = c => !fond || (c.x >= fond.x && c.x <= fond.x + fond.width && c.y >= fond.y - 200 && c.y <= fond.y + fond.height + 200);
  const nomsFixes = /^(Nom table|Infos table|Titre |Deroule|Vote|Choix|Projet \d|Champs projet)/;
  const sujets = [];
  for (const c of zone.children) {
    const brut = c.type === 'TEXT' ? c.characters : c.type === 'STICKY' ? c.text.characters : null;
    if (brut === null || modele(brut)) continue;
    if (c.type === 'TEXT' && (nomsFixes.test(c.name) || !dansFond(c))) continue;
    const texte = brut.replace(/\s+/g, ' ').trim();
    const numero = (texte.match(/^S\d{3,}/) || [''])[0];
    sujets.push({ numero, texte: texte.replace(/^S\d{3,}\s*/, ''), forme: c.type === 'STICKY' ? 'post-it' : 'branche', votes: 0, _b: boite(c) });
  }
  const z = boite(zone);
  let perdus = 0;
  for (const p of tampons) {
    if (p.x < z.x || p.x > z.x + z.w || p.y < z.y || p.y > z.y + z.h) continue;
    const proche = sujets.map(s => [distance(p, s._b), s]).sort((a, b) => a[0] - b[0])[0];
    if (proche && proche[0] <= RAYON) proche[1].votes++; else perdus++;
  }
  const projets = zone.children.filter(c => /^Champs projet \d/.test(c.name)).map(c => c.characters);
  resultat.push({ table, sujets: sujets.map(({ _b, ...s }) => s), votes_non_rattaches: perdus, projets });
}
return resultat;
