// Exemple à remplacer : une liste gardée dans Postgres. En haut le serveur, en bas l'écran.
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { base } from '../base'

type Demande = { id: number; titre: string; faite: boolean }

const lire = createServerFn({ method: 'GET' }).handler(async () => {
  const { rows } = await (await base()).query<Demande>('select id, titre, faite from demandes order by id')
  return rows
})

const ajouter = createServerFn({ method: 'POST' })
  .validator((titre: string) => titre.trim())
  .handler(async ({ data }) => {
    if (data) await (await base()).query('insert into demandes (titre) values ($1)', [data])
  })

const cocher = createServerFn({ method: 'POST' })
  .validator((id: number) => id)
  .handler(async ({ data }) => {
    await (await base()).query('update demandes set faite = not faite where id = $1', [data])
  })

export const Route = createFileRoute('/')({ loader: () => lire(), component: Accueil })

function Accueil() {
  const demandes = Route.useLoaderData()
  const router = useRouter()
  return (
    <main>
      <h1>Mes demandes</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const formulaire = e.currentTarget
          await ajouter({ data: String(new FormData(formulaire).get('titre')) })
          formulaire.reset()
          router.invalidate()
        }}
      >
        <label>
          Nouvelle demande <input name="titre" required />
        </label>
        <button>Ajouter</button>
      </form>
      <ul>
        {demandes.map((d) => (
          <li key={d.id}>
            <label>
              <input
                type="checkbox"
                checked={d.faite}
                onChange={async () => {
                  await cocher({ data: d.id })
                  router.invalidate()
                }}
              />
              {d.titre}
            </label>
          </li>
        ))}
      </ul>
    </main>
  )
}
