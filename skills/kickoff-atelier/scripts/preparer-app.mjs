// Crée une app locale prête à lancer :   node preparer-app.mjs "/chemin/du/dossier vide"
// Copie le modèle, installe ses paquets et écrit .claude/launch.json pour l'aperçu de Claude.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const node = process.execPath
const arreter = (texte) => { console.error(texte); process.exit(1) }

const [majeure, mineure] = process.versions.node.split('.').map(Number)
if (majeure < 22 || (majeure === 22 && mineure < 12)) arreter(`Node ${process.versions.node} est trop ancien : il faut 22.12 ou plus. Voir references/installer-node.md.`)
if (!process.argv[2]) arreter('Indiquer le dossier de l’app.')

const dossier = path.resolve(process.argv[2])
const reprise = fs.existsSync(path.join(dossier, 'src', 'base.ts'))
fs.mkdirSync(dossier, { recursive: true })
if (!reprise && fs.readdirSync(dossier).some((f) => !f.startsWith('.'))) arreter(`Ce dossier n’est pas vide : ${dossier}`)

// Une app déjà commencée n'est jamais recopiée : on refait seulement l'installation.
const modele = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'modele-app')
if (!reprise) fs.cpSync(modele, dossier, { recursive: true })

// npm est livré avec Node. On l'appelle directement, sans dépendre du PATH ni de PowerShell.
const bin = path.dirname(node)
const npm = [
  path.join(bin, 'node_modules', 'npm', 'bin', 'npm-cli.js'), // Windows
  path.join(bin, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'), // Mac
  path.join(fs.realpathSync(bin), '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
].find((f) => fs.existsSync(f))
const cle = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH'
const options = { cwd: dossier, stdio: 'inherit', env: { ...process.env, [cle]: bin + path.delimiter + (process.env[cle] ?? '') } }
const commande = [reprise ? 'install' : 'ci', '--no-fund', '--no-audit', '--loglevel=error']
const { status } = npm ? spawnSync(node, [npm, ...commande], options) : spawnSync(`npm ${commande.join(' ')}`, { ...options, shell: true })
if (status !== 0) arreter('L’installation des paquets a échoué. Vérifier internet, puis relancer la même commande.')

// Node installé par la skill n'est pas dans le PATH : on écrit son chemin complet.
const prive = node.split(path.sep).some((d) => d.endsWith('kickoff-node'))
const fichier = path.join(dossier, '.claude', 'launch.json')
fs.mkdirSync(path.dirname(fichier), { recursive: true })
fs.writeFileSync(fichier, JSON.stringify({
  version: '0.0.1',
  configurations: [{ name: 'app', runtimeExecutable: prive ? node : 'node', runtimeArgs: ['node_modules/vite/bin/vite.js', 'dev'], port: 5180, autoPort: true }],
}, null, 2) + '\n')

console.log(`\nL’app est prête : ${dossier}`)
console.log(`Lancer : « app » dans l’aperçu de Claude, ou dans ce dossier : "${node}" node_modules/vite/bin/vite.js dev`)
if (npm) console.log(`Ajouter un paquet : "${node}" "${npm}" install <nom>`)
