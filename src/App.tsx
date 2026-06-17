import { useEffect, useMemo, useState } from 'react'

const GIVEAWAYS_URL = 'https://www.gamerpower.com/api/giveaways?platform=steam'

type Giveaway = {
  id: number
  title: string
  worth: string
  thumbnail: string
  image: string
  description: string
  open_giveaway_url?: string
  open_giveaway?: string
  published_date: string
  type: string
  platforms: string
  end_date: string
  users: number
  status: string
  gamerpower_url: string
}

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; giveaways: Giveaway[] }
  | { status: 'error'; message: string }

function App() {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    async function loadGiveaways() {
      try {
        const response = await fetch(GIVEAWAYS_URL, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`GamerPower returned ${response.status}`)
        }

        const giveaways = (await response.json()) as Giveaway[]
        setLoadState({ status: 'ready', giveaways })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }

        setLoadState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Could not load the latest giveaways.',
        })
      }
    }

    loadGiveaways()

    return () => controller.abort()
  }, [])

  const activeGiveaways = useMemo(() => {
    if (loadState.status !== 'ready') {
      return []
    }

    return loadState.giveaways
      .filter((giveaway) => giveaway.status.toLowerCase() === 'active')
      .filter((giveaway) => isStillAvailable(giveaway.end_date))
      .sort((a, b) => dateValue(b.published_date) - dateValue(a.published_date))
  }, [loadState])

  return (
    <main className="min-h-screen bg-base-200 text-base-content">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <header className="navbar min-h-0 rounded-box border border-base-300 bg-base-100 px-4 shadow-sm">
          <div className="flex-1">
            <a className="text-xl font-bold tracking-normal" href="/">
              LootDrop
            </a>
          </div>
          <div className="badge badge-success badge-outline hidden sm:inline-flex">
            Steam giveaways
          </div>
        </header>

        <section className="grid gap-6 py-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(360px,0.45fr)] lg:items-end">
          <div className="space-y-5">
            <div className="badge badge-primary badge-lg">Updated today</div>
            <div className="max-w-3xl space-y-4">
              <h1 className="text-4xl font-black leading-tight tracking-normal text-base-content sm:text-5xl lg:text-6xl">
                Free Steam games worth grabbing before they disappear.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-base-content/70 sm:text-lg">
                LootDrop pulls active Steam giveaways from GamerPower and sends
                you straight to Steam search, with the giveaway claim page close
                by when a key or promotion needs extra steps.
              </p>
            </div>
          </div>

          <aside className="stats stats-vertical border border-base-300 bg-base-100 shadow-sm sm:stats-horizontal lg:stats-vertical">
            <div className="stat">
              <div className="stat-title">Available now</div>
              <div className="stat-value text-primary">
                {loadState.status === 'ready' ? activeGiveaways.length : '--'}
              </div>
              <div className="stat-desc">Steam offers passing date filters</div>
            </div>
            <div className="stat">
              <div className="stat-title">Source</div>
              <div className="stat-value text-2xl">GamerPower</div>
              <div className="stat-desc">{formatToday()}</div>
            </div>
          </aside>
        </section>

        <GiveawayContent
          activeGiveaways={activeGiveaways}
          loadState={loadState}
        />
      </section>
    </main>
  )
}

function GiveawayContent({
  activeGiveaways,
  loadState,
}: {
  activeGiveaways: Giveaway[]
  loadState: LoadState
}) {
  if (loadState.status === 'loading') {
    return (
      <section
        aria-label="Loading giveaways"
        className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div className="card border border-base-300 bg-base-100 shadow-sm" key={index}>
            <div className="skeleton h-48 w-full rounded-b-none"></div>
            <div className="card-body gap-4">
              <div className="skeleton h-6 w-3/4"></div>
              <div className="skeleton h-20 w-full"></div>
              <div className="flex gap-2">
                <div className="skeleton h-10 flex-1"></div>
                <div className="skeleton h-10 w-24"></div>
              </div>
            </div>
          </div>
        ))}
      </section>
    )
  }

  if (loadState.status === 'error') {
    return (
      <section className="alert alert-error items-start">
        <span className="font-semibold">Could not load today&apos;s drops.</span>
        <span>{loadState.message}</span>
      </section>
    )
  }

  if (activeGiveaways.length === 0) {
    return (
      <section className="rounded-box border border-base-300 bg-base-100 p-8 text-center shadow-sm">
        <h2 className="text-2xl font-bold tracking-normal">
          No active Steam drops right now
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-base-content/70">
          GamerPower did not return any Steam giveaways that are active and
          still within their listed end date.
        </p>
      </section>
    )
  }

  return (
    <section
      aria-label="Free Steam games"
      className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
    >
      {activeGiveaways.map((giveaway) => (
        <GiveawayCard giveaway={giveaway} key={giveaway.id} />
      ))}
    </section>
  )
}

function GiveawayCard({ giveaway }: { giveaway: Giveaway }) {
  const gameName = cleanGameTitle(giveaway.title)
  const steamSearchUrl = `https://store.steampowered.com/search?term=${encodeURIComponent(
    gameName,
  )}`
  const claimUrl = giveaway.open_giveaway_url ?? giveaway.open_giveaway
  const imageUrl = giveaway.image || giveaway.thumbnail

  return (
    <article className="card h-full overflow-hidden border border-base-300 bg-base-100 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl">
      <figure className="relative aspect-[16/9] bg-base-300">
        <img
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
          src={imageUrl}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <span className="badge badge-primary">{giveaway.type}</span>
          {giveaway.worth !== 'N/A' ? (
            <span className="badge badge-neutral">{giveaway.worth}</span>
          ) : null}
        </div>
      </figure>

      <div className="card-body gap-4 p-5">
        <div className="space-y-2">
          <h2 className="card-title text-xl leading-tight tracking-normal">
            {gameName}
          </h2>
          <p className="line-clamp-3 text-sm leading-6 text-base-content/70">
            {giveaway.description}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-box bg-base-200 p-3">
            <dt className="text-base-content/50">Ends</dt>
            <dd className="font-semibold">{formatDate(giveaway.end_date)}</dd>
          </div>
          <div className="rounded-box bg-base-200 p-3">
            <dt className="text-base-content/50">Claimed by</dt>
            <dd className="font-semibold">{formatNumber(giveaway.users)}</dd>
          </div>
        </dl>

        <div className="card-actions mt-auto grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
          <a
            className="btn btn-primary"
            href={steamSearchUrl}
            rel="noreferrer"
            target="_blank"
          >
            Find on Steam
          </a>
          {claimUrl ? (
            <a
              className="btn btn-outline"
              href={claimUrl}
              rel="noreferrer"
              target="_blank"
            >
              Claim
            </a>
          ) : null}
        </div>
      </div>
    </article>
  )
}

function cleanGameTitle(title: string) {
  return title
    .replace(/\s*\((?:Steam|PC|Epic Games Store|GOG)\)\s*/gi, ' ')
    .replace(/\s*(?:Key\s+)?Giveaway\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function isStillAvailable(date: string) {
  const value = dateValue(date)

  if (value === 0) {
    return true
  }

  return value >= Date.now()
}

function dateValue(date: string) {
  const normalized = date.includes(' ') ? date.replace(' ', 'T') : date
  const value = new Date(normalized).getTime()

  return Number.isNaN(value) ? 0 : value
}

function formatDate(date: string) {
  const value = dateValue(date)

  if (value === 0) {
    return 'TBA'
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(value)
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(undefined, {
    notation: value >= 10000 ? 'compact' : 'standard',
  }).format(value)
}

function formatToday() {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date())
}

export default App
