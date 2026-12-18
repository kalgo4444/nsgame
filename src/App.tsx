import { lazy, Suspense } from 'react'

const ThreeScene = lazy(() => import('./components/ThreeScene'))

function App() {
  return (
    <Suspense fallback={<div className="scene-loading">Yangi yil sahnasi yuklanmoqda…</div>}>
      <ThreeScene />
    </Suspense>
  )
}

export default App
