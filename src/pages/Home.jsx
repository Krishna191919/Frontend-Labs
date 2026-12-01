import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card.jsx'
import { Button } from '../components/ui/Button.jsx'

// Component-based splitting: loaded only when the button is clicked
const StatsPanel = lazy(() => import('../components/StatsPanel.jsx'))

const features = [
  {
    title: 'Critical rendering path',
    body: 'HTML → CSS → JS → pixels: render-blocking resources are kept small and few.',
  },
  {
    title: 'Core Web Vitals',
    body: 'LCP, INP and CLS measured with Lighthouse — image sizing and reserved space do the heavy lifting.',
  },
  {
    title: 'Caching layers',
    body: 'Content-hashed assets ship immutable cache headers; index.html revalidates every time.',
  },
]

export default function Home() {
  const navigate = useNavigate()
  const [showStats, setShowStats] = useState(false)

  // Effect with cleanup: subscribe on mount, unsubscribe on unmount.
  // Under StrictMode (dev) this runs twice — mount, cleanup, mount again —
  // which proves the cleanup actually detaches the listener (no leaks).
  const [width, setWidth] = useState(() => window.innerWidth)

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <section className="space-y-8">
      {/* Hero: flex — stacked on mobile, side-by-side from md: */}
      <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold leading-tight">
            Unit 1 · Topic 1.6 — Web Performance
          </h1>
          <p className="mt-2 text-muted">
            Critical rendering path, Core Web Vitals and caching layers —
            measured with Lighthouse before and after. Start with the{' '}
            <Link
              to="/users"
              className="text-primary underline focus-visible:outline-2 focus-visible:outline-primary"
            >
              users list
            </Link>{' '}
            and watch its chunk load in the Network panel.
          </p>
          <p className="mt-2 text-sm text-muted">
            Viewport width: {width}px (resize listener with cleanup)
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="ghost" onClick={() => setShowStats(true)}>
            Load stats (lazy modal)
          </Button>
          <Button onClick={() => navigate('/users')}>Browse users →</Button>
        </div>
      </div>

      {/* Hero (above the fold): eager + high priority, explicit size, modern format */}
      <img
        src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=75&fm=webp"
        srcSet="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=480&q=75&fm=webp 480w,
                https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=75&fm=webp 800w,
                https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=75&fm=webp 1200w"
        sizes="(min-width: 64rem) 1024px, 100vw"
        width="1200"
        height="800"
        fetchPriority="high"
        alt="Developer workspace with laptop"
        className="w-full rounded-card object-cover"
      />

      {/* Feature grid: layout decides size */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-4">
        {features.map((f) => (
          <Card key={f.title}>
            <h2 className="font-semibold text-primary">{f.title}</h2>
            <p className="mt-2 text-sm text-muted">{f.body}</p>
          </Card>
        ))}
      </div>

      {/* Below the fold: lazy + async decode, dimensions reserve space (no CLS) */}
      <img
        src="https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=800&q=75&fm=webp"
        width="800"
        height="533"
        loading="lazy"
        decoding="async"
        alt="Code on a monitor"
        className="w-full max-w-2xl rounded-card object-cover"
      />

      {showStats && (
        <Suspense
          fallback={
            <p role="status" className="text-muted">
              Loading stats chunk…
            </p>
          }
        >
          <StatsPanel onClose={() => setShowStats(false)} />
        </Suspense>
      )}
    </section>
  )
}
