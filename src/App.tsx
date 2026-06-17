import { useEffect, useMemo, useState } from 'react'

const GIVEAWAYS_URL = 'https://www.gamerpower.com/api/giveaways?platform=steam'
const FEATURED_TYPE_ORDER = ['Game', 'Early Access', 'DLC']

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
  status: string
  gamerpower_url: string
}

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; giveaways: Giveaway[] }
  | { status: 'error'; message: string }

function App() {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  const [selectedType, setSelectedType] = useState('All')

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

  const giveawayTypes = useMemo(() => getGiveawayTypes(activeGiveaways), [activeGiveaways])
  const visibleGiveaways = useMemo(() => {
    if (selectedType === 'All') {
      return activeGiveaways
    }

    return activeGiveaways.filter((giveaway) => giveaway.type === selectedType)
  }, [activeGiveaways, selectedType])
  const groupedGiveaways = useMemo(
    () => groupGiveawaysByType(visibleGiveaways),
    [visibleGiveaways],
  )

  return (
    <main className="min-h-screen scroll-smooth bg-base-200 text-base-content" id="top">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <header className="navbar min-h-0 rounded-box border border-base-300 bg-base-100 px-4 shadow-sm">
          <div className="flex-1">
            <a className="flex items-center gap-3 text-xl font-bold tracking-normal" href="/">
              <LootDropIcon className="h-10 w-10" />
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

        <TypeFilter
          activeGiveaways={activeGiveaways}
          giveawayTypes={giveawayTypes}
          loadState={loadState}
          selectedType={selectedType}
          setSelectedType={setSelectedType}
        />

        <GiveawayContent
          groupedGiveaways={groupedGiveaways}
          loadState={loadState}
          visibleGiveaways={visibleGiveaways}
        />
      </section>
    </main>
  )
}

function TypeFilter({
  activeGiveaways,
  giveawayTypes,
  loadState,
  selectedType,
  setSelectedType,
}: {
  activeGiveaways: Giveaway[]
  giveawayTypes: string[]
  loadState: LoadState
  selectedType: string
  setSelectedType: (type: string) => void
}) {
  if (loadState.status !== 'ready' || activeGiveaways.length === 0) {
    return null
  }

  const options = ['All', ...giveawayTypes]

  return (
    <section
      aria-label="Filter giveaways by type"
      className="flex flex-col gap-3 rounded-box border border-base-300 bg-base-100 p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wide text-base-content/60">
          Filter by type
        </h2>
      </div>
      <div className="join flex overflow-x-auto">
        {options.map((type) => (
          <button
            className={`btn join-item btn-sm sm:btn-md ${
              selectedType === type ? 'btn-primary' : 'btn-ghost'
            }`}
            key={type}
            onClick={() => setSelectedType(type)}
            type="button"
          >
            {type}
            <span className="badge badge-sm">
              {type === 'All'
                ? activeGiveaways.length
                : activeGiveaways.filter((giveaway) => giveaway.type === type).length}
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

function GiveawayContent({
  groupedGiveaways,
  loadState,
  visibleGiveaways,
}: {
  groupedGiveaways: GiveawayGroup[]
  loadState: LoadState
  visibleGiveaways: Giveaway[]
}) {
  if (loadState.status === 'loading') {
    return (
      <section
        aria-label="Loading giveaways"
        className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div
            className="card border border-base-300 bg-base-100 shadow-sm"
            key={index}
          >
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

  if (visibleGiveaways.length === 0) {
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
      className="space-y-10"
    >
      {groupedGiveaways.map((group) => (
        <section className="space-y-4 scroll-mt-24" key={group.type}>
          <div className="sticky top-0 z-20 -mx-4 flex items-end justify-between gap-4 border-b border-base-300 bg-base-200/95 px-4 py-3 backdrop-blur sm:mx-0 sm:border sm:px-4">
            <div>
              <h2 className="text-2xl font-black tracking-normal">
                {getGroupTitle(group.type)}
              </h2>
              <p className="text-sm text-base-content/60">
                {group.items.length} active {group.items.length === 1 ? 'drop' : 'drops'}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center">
              <span className="badge badge-primary badge-outline">{group.type}</span>
              <a className="btn btn-ghost btn-xs" href="#top">
                Top
              </a>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {group.items.map((giveaway) => (
              <GiveawayCard giveaway={giveaway} key={giveaway.id} />
            ))}
          </div>
        </section>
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
          <GiveawayPrice giveaway={giveaway} />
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

        <dl className="grid gap-3 text-sm">
          <div className="rounded-box bg-base-200 p-3">
            <dt className="text-base-content/50">Ends</dt>
            <dd className="font-semibold">{formatDate(giveaway.end_date)}</dd>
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

function GiveawayPrice({ giveaway }: { giveaway: Giveaway }) {
  if (giveaway.worth === 'N/A') {
    return null
  }

  if (isGameGiveaway(giveaway.type)) {
    return (
      <span className="badge badge-neutral gap-1.5">
        <span className="line-through decoration-error decoration-2">
          {giveaway.worth}
        </span>
        <span className="font-bold text-success">Free</span>
      </span>
    )
  }

  return <span className="badge badge-neutral">{giveaway.worth}</span>
}

type GiveawayGroup = {
  type: string
  items: Giveaway[]
}

function LootDropIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect fill="#121826" height="64" rx="16" width="64" />
      <path
        d="M19 24.5 32 17l13 7.5v15L32 47l-13-7.5v-15Z"
        fill="#38bdf8"
      />
      <path
        d="m19 24.5 13 7.5 13-7.5M32 32v15"
        stroke="#0f172a"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="4"
      />
      <path
        d="M22.5 19.5 32 14l9.5 5.5"
        stroke="#facc15"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="4"
      />
      <path
        d="M19 39.5 32 47l13-7.5"
        stroke="#f97316"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="4"
      />
      <circle cx="47" cy="16" fill="#22c55e" r="5" />
    </svg>
  )
}

function getGiveawayTypes(giveaways: Giveaway[]) {
  return sortGiveawayTypes(
    Array.from(new Set(giveaways.map((giveaway) => giveaway.type))),
  )
}

function groupGiveawaysByType(giveaways: Giveaway[]): GiveawayGroup[] {
  const groups = giveaways.reduce<Map<string, Giveaway[]>>((byType, giveaway) => {
    const groupType = getGroupType(giveaway.type)
    const typeGiveaways = byType.get(groupType) ?? []
    typeGiveaways.push(giveaway)
    byType.set(groupType, typeGiveaways)

    return byType
  }, new Map())

  return Array.from(groups, ([type, items]) => ({ type, items })).sort((a, b) =>
    compareGiveawayTypes(a.type, b.type),
  )
}

function sortGiveawayTypes(types: string[]) {
  return [...types].sort(compareGiveawayTypes)
}

function compareGiveawayTypes(a: string, b: string) {
  const aRank = getTypeRank(a)
  const bRank = getTypeRank(b)

  if (aRank !== bRank) {
    return aRank - bRank
  }

  return a.localeCompare(b)
}

function getTypeRank(type: string) {
  const index = FEATURED_TYPE_ORDER.findIndex(
    (featuredType) => normalizeType(featuredType) === normalizeType(type),
  )

  return index === -1 ? FEATURED_TYPE_ORDER.length : index
}

function getGroupTitle(type: string) {
  if (type === 'Other') {
    return 'Other'
  }

  if (type.toLowerCase().endsWith('s')) {
    return type
  }

  return `${type}s`
}

function getGroupType(type: string) {
  if (getTypeRank(type) >= FEATURED_TYPE_ORDER.length) {
    return 'Other'
  }

  return type
}

function isGameGiveaway(type: string) {
  return normalizeType(type) === 'game'
}

function normalizeType(type: string) {
  return type.trim().toLowerCase()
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

function formatToday() {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date())
}

export default App
