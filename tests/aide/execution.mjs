// Une exécution du script du Google Sheet, dans son propre processus, sur un faux Google rangé sur le disque.
// Lancée plusieurs fois en parallèle par test_concurrence.mjs. Usage : node execution.mjs dossier avec|sans fonction
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const [base, verrouillage, fonction] = process.argv.slice(2);
const attendre = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const lenteur = () => attendre(Math.random() * 6);           // Google met un peu de temps à répondre
const ecrire = (f, c) => { const t = `${f}.${process.pid}.tmp`; fs.writeFileSync(t, c); fs.renameSync(t, f); };
const lister = d => fs.readdirSync(d).filter(n => !n.endsWith('.tmp')).sort();
const iter = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };

// Un onglet : un fichier par ligne. Deux écritures sur la même ligne s'écrasent, comme dans Google.
const feuille = nom => {
  const d = path.join(base, 'onglets', nom);
  const ligne = n => { try { return JSON.parse(fs.readFileSync(path.join(d, String(n)), 'utf8')); } catch { return []; } };
  const derniere = () => { lenteur(); return Math.max(0, ...lister(d).map(Number)); };
  const plage = (l, k, nl, nk) => ({
    getDisplayValues: () => { lenteur(); return Array.from({ length: nl }, (_, i) => { const v = ligne(l + i); return Array.from({ length: nk }, (_, j) => {
      const x = v[k - 1 + j]; return x === '=ROW()-1' ? nom[0] + String(l + i - 1).padStart(3, '0') : x || ''; }); }); },
    setValues: v => { lenteur(); v.forEach((x, i) => { const a = ligne(l + i); x.forEach((y, j) => { a[k - 1 + j] = y; }); ecrire(path.join(d, String(l + i)), JSON.stringify(a)); }); },
  });
  return { getLastRow: derniere, getRange: (l, k, nl = 1, nk = 1) => plage(l, k, nl, nk), getDataRange: () => plage(1, 1, derniere(), ligne(1).length) };
};
const fichier = f => ({ getId: () => path.basename(f), getName: () => path.basename(f), getMimeType: () => 'application/json',
  getDateCreated: () => fs.statSync(f).mtimeMs, getBlob: () => ({ getDataAsString: () => { lenteur(); return fs.readFileSync(f, 'utf8'); } }) });
const dossier = d => ({ getName: () => path.basename(d), getUrl: () => 'https://drive/' + path.basename(d),
  getFoldersByName: n => iter(fs.existsSync(path.join(d, n)) ? [dossier(path.join(d, n))] : []),
  getFolders: () => { lenteur(); return iter(lister(d).map(n => dossier(path.join(d, n)))); },
  getFiles: () => { lenteur(); return iter(lister(d).map(n => fichier(path.join(d, n)))); },
  createFolder: n => { lenteur(); fs.mkdirSync(path.join(d, n), { recursive: true }); return dossier(path.join(d, n)); },
  createFile: (n, c) => ecrire(path.join(d, n), c) });
const cle = path.join(base, 'verrou');
const verrou = { tryLock: ms => { if (verrouillage === 'sans') return true;
  for (const fin = Date.now() + ms; Date.now() < fin; attendre(5)) try { fs.mkdirSync(cle); return true; } catch {} return false; },
  releaseLock: () => { if (verrouillage !== 'sans') fs.rmdirSync(cle); } };
const memoire = path.join(base, 'memoire');
const racine = dossier(path.join(base, 'drive'));

const g = vm.createContext({ JSON, Date, Logger: { log: m => console.error(m) },
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: feuille, getId: () => 's' }), openById: () => ({ getSheets: () => [feuille('Tally')] }), flush() {} },
  DriveApp: { getFolderById: () => racine },
  LockService: { getDocumentLock: () => verrou, getScriptLock: () => verrou },
  PropertiesService: { getDocumentProperties: () => ({ getProperties: () => Object.fromEntries(lister(memoire).map(n => [n, 'oui'])), setProperty: n => ecrire(path.join(memoire, n), 'oui') }) } });
vm.runInContext(fs.readFileSync(new URL('../../skills/kickoff-preparer/assets/kickoff.gs', import.meta.url), 'utf8'), g);
g.REGLAGES.DOSSIER_ID = 'racine'; g.REGLAGES.REPONSES_ID = 'tally';
g[fonction]();
