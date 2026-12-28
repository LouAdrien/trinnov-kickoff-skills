// Calcule les formules écrites par kickoff.gs. Seulement ce qu'elles utilisent : IF, ROW, MAX, FILTER, INDEX,
// les opérateurs > = <> + - &, une case fixe ($H$1), une case voisine (B2) et une colonne entière (A:A).
// Une erreur se propage comme dans un tableur : elle ne compte que si IF garde la branche où elle se trouve.
const ERREUR = Symbol('#REF!');

export function calculer(formule, { ligne, lire, lignes }) {
  const jetons = formule.slice(1).match(/"[^"]*"|(?:'[^']+'!)?\$?[A-Z]+(?::\$?[A-Z]+|\$?\d+)|[A-Z]+(?=\()|\d+|<>|[>=+\-&();]/g);
  if (jetons.join('') !== formule.slice(1)) throw new Error('Formule non comprise : ' + formule);
  let p = 0;
  const colonne = l => [...l].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  const prendre = x => { if (jetons[p] !== x) throw new Error(`« ${x} » attendu dans ${formule}`); p++; };
  const sur = (a, b, f) => a === ERREUR || b === ERREUR ? ERREUR : Array.isArray(a) ? a.map(x => f(x, b)) : f(a, b);
  const vide = x => x === '' || x == null;
  const OPERATEURS = {
    '&': (a, b) => String(a ?? '') + String(b ?? ''), '+': (a, b) => Number(a) + Number(b), '-': (a, b) => Number(a) - Number(b),
    '>': (a, b) => Number(a) > Number(b), '=': (a, b) => (vide(a) && vide(b)) || a === b, '<>': (a, b) => !((vide(a) && vide(b)) || a === b),
  };
  const NIVEAUX = [['>', '=', '<>'], ['&'], ['+', '-']];
  const niveau = n => {
    if (n === NIVEAUX.length) return valeur();
    let a = niveau(n + 1);
    while (NIVEAUX[n].includes(jetons[p])) { const o = jetons[p++]; a = sur(a, niveau(n + 1), OPERATEURS[o]); }
    return a;
  };
  function valeur() {
    const j = jetons[p++];
    if (j[0] === '"') return j.slice(1, -1);
    if (/^\d+$/.test(j)) return Number(j);
    if (jetons[p] === '(') return fonction(j);
    const [, onglet, a, b, l] = j.match(/^(?:'([^']+)'!)?\$?([A-Z]+)(?::\$?([A-Z]+)|\$?(\d+))$/);
    if (l) return lire(onglet, Number(l), colonne(a));
    if (a !== b) throw new Error('Une seule colonne à la fois : ' + j);
    return Array.from({ length: lignes(onglet) }, (_, i) => lire(onglet, i + 1, colonne(a)));
  }
  function fonction(nom) {
    prendre('(');
    if (nom === 'ROW' && jetons[p] === ')') { p++; return ligne; }
    if (nom === 'ROW') { const c = valeur(); prendre(')'); return c.map((_, i) => i + 1); }
    const args = [];
    do args.push(niveau(0)); while (jetons[p] === ';' && ++p);
    prendre(')');
    if (nom === 'IF') return args[0] === ERREUR ? ERREUR : args[0] ? args[1] : args[2];
    if (nom === 'MAX') return Math.max(...args[0]);
    if (nom === 'FILTER') return args[0].filter((_, i) => args[1][i]);
    if (nom === 'INDEX') { const n = args[1]; return n < 1 || n > args[0].length ? ERREUR : args[0][n - 1]; }
    throw new Error('Fonction inconnue : ' + nom);
  }
  const resultat = niveau(0);
  if (p !== jetons.length) throw new Error('Formule mal formée : ' + formule);
  if (resultat === ERREUR) throw new Error('#REF! dans ' + formule);
  return resultat;
}
