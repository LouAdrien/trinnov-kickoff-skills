// La base Postgres de l'app. Rien à installer : elle tourne dans l'app et garde ses données dans « donnees ».
import { PGlite } from '@electric-sql/pglite'

// Les tables. Relu à chaque modification de ce fichier : garder « if not exists ».
// Nouvelle colonne : alter table demandes add column if not exists priorite text;
const TABLES = `
  create table if not exists demandes (
    id serial primary key,
    titre text not null,
    faite boolean not null default false,
    creee_le timestamptz not null default now()
  );
`

// Une seule base ouverte, même quand Vite recharge ce fichier.
const memoire = globalThis as { postgres?: Promise<PGlite> }
let prete: Promise<PGlite> | undefined

async function ouvrir() {
  const postgres = await (memoire.postgres ??= PGlite.create('./donnees'))
  await postgres.exec(TABLES)
  return postgres
}

export const base = () => (prete ??= ouvrir())
