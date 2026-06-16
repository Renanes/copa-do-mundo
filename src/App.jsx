import React, { useRef, useState } from 'react'
import { useStore, exportJSON, parseImport } from './store.jsx'
import { groupsComplete, thirdsReady, buildBracket } from './logic.js'
import { Modal } from './components/ui.jsx'
import Dashboard from './components/Dashboard.jsx'
import Teams from './components/Teams.jsx'
import Groups from './components/Groups.jsx'
import Thirds from './components/Thirds.jsx'
import Bracket from './components/Bracket.jsx'
import Champion from './components/Champion.jsx'

const TABS = [
  { id: 'dashboard', label: 'Painel', icon: '◎' },
  { id: 'teams', label: 'Duplas', icon: '⚇' },
  { id: 'groups', label: 'Grupos', icon: '▦' },
  { id: 'thirds', label: 'Terceiros', icon: '⚖' },
  { id: 'bracket', label: 'Mata-mata', icon: '🏆' },
  { id: 'champion', label: 'Campeão', icon: '★' }
]

export default function App() {
  const { state, dispatch, hasStorage } = useStore()
  const [tab, setTab] = useState('dashboard')
  const [resetOpen, setResetOpen] = useState(false)
  const [importErr, setImportErr] = useState('')
  const fileRef = useRef(null)

  const championId = buildBracket(state.knockout)?.championId || null

  function go(id) {
    setTab(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleImportFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const next = parseImport(String(reader.result))
        dispatch({ type: 'IMPORT', state: next })
        setImportErr('')
        go('dashboard')
      } catch (err) {
        setImportErr(err.message || 'Falha ao importar.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="app">
      <div className="pitch-bg" aria-hidden="true" />
      <aside className="rail">
        <div className="brand">
          <div className="brand__mark" aria-hidden="true">
            <span>CA</span>
          </div>
          <div className="brand__text">
            <strong>Copa do Mundo</strong>
            <span>ARENA · EA FC 26</span>
          </div>
        </div>

        <nav className="nav" aria-label="Navegação principal">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`nav__item${tab === t.id ? ' is-active' : ''}`}
              onClick={() => go(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
            >
              <span className="nav__icon" aria-hidden="true">{t.icon}</span>
              <span className="nav__label">{t.label}</span>
              {t.id === 'champion' && championId && <span className="nav__dot" aria-hidden="true" />}
            </button>
          ))}
        </nav>

        <div className="rail__foot">
          <div className="data-actions">
            <button className="btn btn--ghost btn--sm" onClick={() => exportJSON(state)} title="Baixar backup do torneio">
              ⤓ Exportar
            </button>
            <button className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()} title="Restaurar backup">
              ⤒ Importar
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleImportFile} />
          </div>
          <button className="btn btn--danger-ghost btn--sm" onClick={() => setResetOpen(true)}>
            ↺ Resetar torneio
          </button>
          <p className="storage-note">
            {hasStorage ? '● Salvo automaticamente neste navegador' : '○ Sem localStorage — use Exportar para salvar'}
          </p>
        </div>
      </aside>

      <main className="content">
        {tab === 'dashboard' && <Dashboard go={go} />}
        {tab === 'teams' && <Teams />}
        {tab === 'groups' && <Groups />}
        {tab === 'thirds' && <Thirds />}
        {tab === 'bracket' && <Bracket />}
        {tab === 'champion' && <Champion go={go} />}
      </main>

      <Modal
        open={resetOpen}
        title="Resetar torneio?"
        onClose={() => setResetOpen(false)}
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setResetOpen(false)}>Cancelar</button>
            <button
              className="btn btn--danger"
              onClick={() => { dispatch({ type: 'RESET' }); setResetOpen(false); go('dashboard') }}
            >
              Apagar tudo e recomeçar
            </button>
          </>
        }
      >
        <p>Isso apaga grupos, placares, fases e campeão, voltando às 12 duplas originais. Esta ação não pode ser desfeita.</p>
        <p className="muted">Dica: exporte um backup antes, se quiser guardar este torneio.</p>
      </Modal>

      <Modal open={!!importErr} title="Erro ao importar" onClose={() => setImportErr('')}
        footer={<button className="btn" onClick={() => setImportErr('')}>Ok</button>}>
        <p>{importErr}</p>
      </Modal>
    </div>
  )
}
