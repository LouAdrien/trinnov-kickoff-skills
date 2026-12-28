// Un faux Google Sheet et un faux Drive, en mémoire, pour exécuter kickoff.gs sans compte Google.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { calculer } from './formules.mjs';

const code = fs.readFileSync(new URL('../../skills/kickoff-preparer/assets/kickoff.gs', import.meta.url), 'utf8');

export function fauxGoogle({ reponses = [], maintenant } = {}) {
  const feuilles = {};
  let numero = 0;
  class Feuille {
    constructor(nom) { this.nom = nom; this.id = 1000 + ++numero; this.max = 1000; this.c = []; this.formats = {}; this.protections = []; this.regles = {}; }
    getSheetId() { return this.id; }
    getMaxRows() { return this.max; }
    // Google compte aussi les cases dont la formule affiche du vide.
    getLastRow() { let n = 0; this.c.forEach((l, i) => { if (l && l.some(v => v !== '' && v != null)) n = i + 1; }); return n; }
    setFrozenRows() {}
    getProtections() { return this.protections; }
    getDataRange() { let larg = 1; this.c.forEach(l => { larg = Math.max(larg, (l || []).length); }); return this.getRange(1, 1, Math.max(this.getLastRow(), 1), larg); }
    /** Des lignes vides entrent sous la ligne l ; tout ce qui est dessous descend. */
    insertRowsAfter(l, n) { while (this.c.length < l) this.c.push([]); this.c.splice(l, 0, ...Array.from({ length: n }, () => [])); this.max += n; }
    /** La valeur d'une case, formule calculée. l et k partent de 0. */
    valeur(l, k) {
      const v = (this.c[l] || [])[k];
      if (!v || !v.formule) return v ?? '';
      const f = onglet => onglet ? feuilles[onglet] : this;
      return calculer(v.formule, { ligne: l + 1, lire: (o, ligne, colonne) => f(o).valeur(ligne - 1, colonne), lignes: o => f(o).c.length });
    }
    affiche(l, k) {
      const n = this.valeur(l, k), f = this.formats[k];
      if (typeof n === 'number' && f && f !== '@') return f.replace(/"/g, '').replace(/0+$/, z => String(n).padStart(z.length, '0'));
      return String(n);
    }
    getRange(l, k, nl = 1, nk = 1) {
      const F = this;
      const poser = (v, f) => { assert.equal(v.length, nl); v.forEach((x, i) => { assert.equal(x.length, nk); x.forEach((y, j) => { (F.c[l - 1 + i] ||= [])[k - 1 + j] = f(y, k - 1 + j); }); }); return r; };
      const r = {
        getDisplayValues: () => Array.from({ length: nl }, (_, i) => Array.from({ length: nk }, (_, j) => F.affiche(l - 1 + i, k - 1 + j))),
        getFormulas: () => Array.from({ length: nl }, (_, i) => Array.from({ length: nk }, (_, j) => (F.c[l - 1 + i] || [])[k - 1 + j]?.formule || '')),
        setValues: v => poser(v, x => x),
        setFormulas: v => poser(v, (x, c) => { assert.notEqual(F.formats[c], '@', 'une formule dans une case de texte ne se calcule pas'); return { formule: x }; }),
        setNumberFormat(f) { for (let j = 0; j < nk; j++) F.formats[k - 1 + j] = f; return r; },
        setDataValidation(x) { F.regles[k - 1] = x; return r; },
        protect() { const p = { setDescription: () => p, setWarningOnly: b => { p.alerte = b; return p; } }; F.protections.push(p); return p; },
      };
      for (const m of ['setFontWeight', 'setBackground', 'setFontColor', 'setVerticalAlignment', 'setWrap', 'setNote']) r[m] = () => r;
      return r;
    }
  }
  let id = 0;
  const iter = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  class Fichier { constructor(n, c, t) { Object.assign(this, { n, c, t, id: 'f' + ++id }); } getId() { return this.id; } getName() { return this.n; } getMimeType() { return this.t; } getSize() { return this.c.length; } getLastUpdated() { return this.maj || 0; } getUrl() { return 'https://drive/' + this.id; } setContent(c) { this.c = c; } }
  class Dossier {
    constructor(n) { this.n = n; this.id = 'd' + ++id; this.d = []; this.f = []; }
    getId() { return this.id; } getName() { return this.n; } getUrl() { return 'https://drive/' + this.id; }
    getFolders() { return iter(this.d); } getFiles() { return iter(this.f); }
    getFoldersByName(n) { return iter(this.d.filter(x => x.n === n)); } getFilesByName(n) { return iter(this.f.filter(x => x.n === n)); }
    createFolder(n) { const x = new Dossier(n); this.d.push(x); return x; } createFile(n, c, t) { const x = new Fichier(n, c, t); this.f.push(x); return x; }
  }
  const verrou = { pris: false };
  const racine = new Dossier('Kickoff'), declencheurs = [], documents = {};
  const classeur = { getSheetByName: n => feuilles[n] || null, insertSheet: n => (feuilles[n] = new Feuille(n)), getId: () => 'sheet1', getUrl: () => 'https://sheet' };
  const tally = new Feuille('Tally'); tally.c = reponses;
  const regle = () => { const x = { requireValueInList: l => { x.liste = l; return x; }, setAllowInvalid: () => x, build: () => x }; return x; };
  const FausseDate = maintenant ? class extends Date { constructor(...a) { super(...(a.length ? a : [maintenant])); } } : Date;
  const g = vm.createContext({
    Date: FausseDate, JSON, Logger: { log() {} },
    SpreadsheetApp: { getActiveSpreadsheet: () => classeur, openById: () => ({ getSheets: () => [tally] }), newDataValidation: regle, flush() {}, ProtectionType: { RANGE: 1 } },
    DriveApp: { getFileById: () => ({ getParents: () => iter([racine]) }), getFolderById: () => racine, getRootFolder: () => racine },
    DocumentApp: { openById: i => documents[i] },
    LockService: { getDocumentLock: () => ({ tryLock: () => !verrou.pris && (verrou.pris = true), releaseLock() { verrou.pris = false; } }) },
    ScriptApp: { getProjectTriggers: () => declencheurs, newTrigger: h => ({ timeBased: () => ({ everyMinutes: m => ({ create: () => declencheurs.push({ m, getHandlerFunction: () => h }) }) }) }) },
  });
  vm.runInContext(code, g);
  g.REGLAGES.REPONSES_ID = 'tally';
  // Un Google Doc réduit à son tableau : [[intitulé, réponse], …]
  const creerDoc = (dossier, nom, lignes, maj = 1) => {
    const f = dossier.createFile(nom, '', 'application/vnd.google-apps.document'); f.maj = maj;
    const cellule = (l, k) => ({ getText: () => lignes[l][k], setText: v => { lignes[l][k] = v; } });
    const tableau = { getNumRows: () => lignes.length, getRow: l => ({ getNumCells: () => lignes[l].length, getCell: k => cellule(l, k) }) };
    documents[f.id] = { getBody: () => ({ getTables: () => [tableau] }), saveAndClose() {}, lignes };
    return documents[f.id];
  };
  /** Un appel « batchUpdate » de l'API Google Sheets : ses demandes s'appliquent ensemble, sans personne au milieu. */
  const batchUpdate = ({ requests }) => requests.forEach(d => {
    const [nom, x] = Object.entries(d)[0], { sheetId } = x.range || x.start;
    const F = Object.values(feuilles).find(f => f.id === sheetId);
    assert.ok(F, 'sheetId inconnu : ' + sheetId);
    if (nom === 'insertDimension') { assert.equal(x.range.dimension, 'ROWS'); F.insertRowsAfter(x.range.startIndex, x.range.endIndex - x.range.startIndex); }
    else if (nom === 'updateCells') { assert.equal(x.fields, 'userEnteredValue'); x.rows.forEach((l, i) => l.values.forEach((v, j) => {
      (F.c[x.start.rowIndex + i] ||= [])[x.start.columnIndex + j] = v.userEnteredValue ? v.userEnteredValue.stringValue : ''; })); }
    else assert.fail('Demande non prévue : ' + nom);
  });
  return { g, feuilles, racine, declencheurs, tally, creerDoc, documents, verrou, batchUpdate };
}
