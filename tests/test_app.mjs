// La préparation d'une app locale : refus d'un dossier déjà utilisé, sans rien installer.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../skills/kickoff-atelier/scripts/preparer-app.mjs', import.meta.url))
const lancer = (...a) => spawnSync(process.execPath, [script, ...a], { encoding: 'utf8' })

test('un dossier non vide n’est jamais touché', () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'app é '))
  fs.writeFileSync(path.join(dossier, 'notes.txt'), 'à garder')
  const r = lancer(dossier)
  assert.equal(r.status, 1)
  assert.match(r.stderr, /pas vide/)
  assert.deepEqual(fs.readdirSync(dossier), ['notes.txt'])
  fs.rmSync(dossier, { recursive: true })
})

test('le dossier est obligatoire', () => assert.equal(lancer().status, 1))
