// Exécute les scripts du board sur un faux FigJam, en mémoire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const lire = f => fs.readFileSync(new URL('../skills/' + f, import.meta.url), 'utf8');
const Asynchrone = Object.getPrototypeOf(async () => {}).constructor;
const lancer = (code, donnees, figma) => new Asynchrone('figma', code.replace(/\/\*DONNEES\*\/[\s\S]*?\/\*FIN\*\//, () => JSON.stringify(donnees)))(figma);

let compteur = 0;
function noeud(type, props, parent) {
  const n = { id: `1:${++compteur}`, type, name: '', x: 0, y: 0, width: 200, height: 36, children: [], ...props };
  const t = { characters: props.texte || '', getRangeAllFontNames: () => [{ family: 'Inter', style: 'Medium' }], fontName: {} };
  if (type === 'TEXT') { n.getRangeAllFontNames = t.getRangeAllFontNames; n.characters = t.characters; if (!n.name) n.name = t.characters; }
  if (type === 'STICKY' || type === 'SHAPE_WITH_TEXT') n.text = t;
  Object.defineProperty(n, 'absoluteTransform', { get: () => { const p = n.parent ? n.parent.absoluteTransform : [[1, 0, 0], [0, 1, 0]]; return [[1, 0, p[0][2] + n.x], [0, 1, p[1][2] + n.y]]; } });
  n.clone = () => noeud(type, { ...props, name: n.name, x: n.x, y: n.y + 84, texte: type === 'TEXT' ? n.characters : t.characters }, n.parent);
  if (parent) { n.parent = parent; parent.children.push(n); }
  return n;
}
function board() {
  const page = { children: [] };
  for (const [i, nom] of ['Table 1', 'Table 2'].entries()) {
    const z = noeud('SECTION', { name: nom, x: 200 + 2880 * i, y: 2920, width: 2720, height: 1500 });
    page.children.push(z);
    noeud('SHAPE_WITH_TEXT', { name: 'Fond sujets', x: 784, y: 344, width: 1040, height: 716 }, z);
    noeud('TEXT', { name: nom, texte: nom, x: 824, y: 675 }, z);
    noeud('TEXT', { name: 'Nom table', texte: `${nom} : Grave`, x: 272, y: 104 }, z);
    noeud('TEXT', { name: 'Titre sujets', texte: 'Sujets de la table', x: 784, y: 280 }, z);
    noeud('TEXT', { name: 'Titre ajouts', texte: 'Vos ajouts en post-it', x: 784, y: 1108 }, z);
    for (let k = 0; k < 6; k++) noeud('TEXT', { texte: 'S···  Sujet du formulaire (prénom)', x: 1038, y: 390 + 84 * k }, z);
    for (let k = 0; k < 2; k++) noeud('TEXT', { texte: 'Nouveau sujet : à écrire ici', x: 1038, y: 894 + 84 * k }, z);
    for (let k = 0; k < 4; k++) noeud('STICKY', { texte: k < 2 ? 'Irritant :\n…' : 'Opportunité :\n…', x: 784 + 266 * k, y: 1176, width: 240, height: 240 }, z);
    noeud('TEXT', { name: 'Champs projet 1', texte: 'N° :\nSujet :', x: 1952, y: 424 }, z);
  }
  const tampons = [];
  page.findAllWithCriteria = () => tampons;
  return { figma: { currentPage: page, loadFontAsync: async () => {} }, page, tampons };
}
const sujet = (i, table = 1, type = 'irritant') => ({ numero: `S${String(i).padStart(3, '0')}`, titre: `Sujet numéro ${i}`, prenom: 'Camille', table, type });

test('pose 7 branches puis 4 post-it, garde une invitation, signale le reste', async () => {
  const { figma, page } = board();
  const r = await lancer(lire('kickoff-board/scripts/poser-sujets.js'), [...Array.from({ length: 12 }, (_, i) => sujet(i + 1)), sujet(20, 9), { titre: 'x', table: 1 }], figma);
  assert.equal(r.poses.filter(p => p.forme === 'branche').length, 7);
  assert.equal(r.poses.filter(p => p.forme === 'post-it').length, 4);
  assert.deepEqual(r.non_places.map(n => n.raison), ['table 1 pleine', 'table 9 absente du board', 'numéro absent']);
  assert.equal(page.children[0].children.filter(c => /^Nouveau sujet/.test(c.characters || '')).length, 1);
});

test('relancé, ne pose rien deux fois et ajoute seulement les nouveaux', async () => {
  const { figma } = board();
  const code = lire('kickoff-board/scripts/poser-sujets.js');
  await lancer(code, [sujet(1), sujet(2)], figma);
  const r = await lancer(code, [sujet(1), sujet(2), sujet(3, 2)], figma);
  assert.deepEqual(r.deja_presents, ['S001', 'S002']);
  assert.deepEqual(r.poses.map(p => p.numero), ['S003']);
});

test('relit les sujets, les ajouts et les votes, sans les textes du modèle', async () => {
  const { figma, page, tampons } = board();
  await lancer(lire('kickoff-board/scripts/poser-sujets.js'), [sujet(1), sujet(2), sujet(3, 2)], figma);
  const z = page.children[0];
  z.children.find(c => /^Nouveau sujet/.test(c.characters || '')).characters = 'Un ajout fait à la main';
  z.children.find(c => c.type === 'STICKY').text.characters = 'Irritant :\nLes badges perdus';
  const s1 = z.children.find(c => /^S001/.test(c.characters || ''));
  for (const [dx, dy] of [[210, 5], [230, 20]]) tampons.push(noeud('STAMP', { x: z.x + s1.x + dx, y: z.y + s1.y + dy, width: 40, height: 40 }));
  tampons.push(noeud('STAMP', { x: z.x + 30, y: z.y + 1450, width: 40, height: 40 }));
  const r = await lancer(lire('kickoff-board/scripts/lire-board.js'), null, figma);
  assert.deepEqual(r[0].sujets.map(s => [s.numero, s.texte, s.votes]), [
    ['S001', 'Sujet numéro 1 (Camille)', 2], ['S002', 'Sujet numéro 2 (Camille)', 0],
    ['', 'Un ajout fait à la main', 0], ['', 'Irritant : Les badges perdus', 0]]);
  assert.equal(r[0].votes_non_rattaches, 1);
  assert.equal(r[1].sujets.length, 1);
  assert.equal((await lancer(lire('kickoff-board/scripts/lire-board.js'), 2, figma)).length, 1);
});
