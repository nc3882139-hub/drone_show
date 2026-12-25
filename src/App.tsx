import { lazy, Suspense, useEffect } from 'react'

const Workspace = lazy(() => import('./components/Workspace'))

export default function App() {
  // Initialize the app
  useEffect(() => {
    // This is where we'd initialize the main application
    console.log('DOTVERSE Particle Portrait Studio initialized')
  }, [])

  return (
    <section className="min-h-screen bg-dark bg-gradient">
      <Suspense fallback={<div className="dotverse-loading">Loading studio…</div>}>
        <Workspace />
      </Suspense>
    </section>
  )
}