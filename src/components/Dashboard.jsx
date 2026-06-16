import React, { useMemo } from 'react'
import { useStore } from '../store.jsx'
import { groupsComplete, thirdsReady, buildBracket, allStandings, GROUP_KEYS } from '../logic.js'
import { SectionHead, TeamTag } from './ui.jsx'

// Etapas do roteiro do organizador.
const STEPS = [
  { id: 'teams', label: 'Conferir duplas' },
  { id: 'groups', label: 'Sortear grupos' },
  { id: 'groupplay', label: 'Jogar grupos' },
  { id: 'thirds', label: 'Repescagem' },
  { id: 'bracket', label: 'Mata-mata' },
  { id: 'champion', label: 'Campeão' }
]

export default function Dashboard({ go }) {
  const { state } = useStore()
  const teamById = useMemo(() => Object.fromEntries(state.teams.map((t) => [t.id, t])), [state.teams])

  const champion = buildBracket(state.knockout)?.championId
  const gComplete = groupsComplete(state)
  const tReady = thirdsReady(state)
  const koStarted = state.knockout?.started

  // índice da etapa atual
  let stepIdx = 0
  if (state.groupsConfirmed) stepIdx = 2
  if (gComplete) stepIdx = 3
  if (tReady) stepIdx = 4
  if (champion) stepIdx = 5

  const stage = champion
    ? 'Torneio concluído'
    : koStarted ? 'Mata-mata'
    : tReady ? 'Montar mata-mata'
    : gComplete ? 'Disputa dos terceiros'
    : state.groupsConfirmed ? 'Fase de grupos'
    : 'Sorteio dos grupos'

  // próximo jogo
  const next = computeNext(state, teamById)

  // estatísticas de jogos
  const groupDone = state.groupMatches.filter((m) => m.played).length
  const groupTotal = state.groupMatches.length

  return (
    <section className="view view--dash reveal">
      <SectionHead kicker="Painel de controle" title="Copa do Mundo Arena">
        <span className="live-chip">{champion ? '● ENCERRADO' : '● AO VIVO'}</span>
      </SectionHead>

      {/* Hero: fase atual + próximo jogo */}
      <div className="dash-hero">
        <div className="dash-hero__phase">
          <p className="kicker">Fase atual</p>
          <h2>{stage}</h2>
          <div className="steps">
            {STEPS.map((s, i) => (
              <button
                key={s.id}
                className={`steps__item${i < stepIdx ? ' is-done' : ''}${i === stepIdx ? ' is-current' : ''}`}
                onClick={() => go(s.id === 'groupplay' ? 'groups' : s.id)}
              >
                <span className="steps__dot">{i < stepIdx ? '✓' : i + 1}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="dash-hero__next">
          <p className="kicker">Próximo jogo</p>
          {next ? (
            <div className="next-match">
              <span className="next-match__round">{next.label}</span>
              <div className="next-match__teams">
                <TeamTag team={next.home} compact />
                <span className="vs">VS</span>
                <TeamTag team={next.away} compact />
              </div>
              <button className="btn btn--sm" onClick={() => go(next.tab)}>Registrar resultado →</button>
            </div>
          ) : (
            <div className="next-match next-match--empty">
              <span aria-hidden="true" className="next-match__icon">{champion ? '🏆' : '🎲'}</span>
              <p>{champion ? 'Temos um campeão!' : 'Nenhum jogo pendente nesta fase.'}</p>
              {champion && <button className="btn btn--sm" onClick={() => go('champion')}>Ver campeão →</button>}
            </div>
          )}
        </div>
      </div>

      {/* Métricas */}
      <div className="dash-metrics">
        <Metric label="Duplas" value={state.teams.length} sub="inscritas" onClick={() => go('teams')} />
        <Metric label="Jogos de grupo" value={`${groupDone}/${groupTotal || 22}`} sub="concluídos" onClick={() => go('groups')} />
        <Metric label="Fase" value={stage} sub="atual" />
        <Metric label="Total do torneio" value="30" sub="jogos previstos" />
      </div>

      {/* Resumo de líderes quando há grupos */}
      {state.groupsConfirmed && (
        <div className="dash-leaders">
          <h3 className="block-title">Líderes dos grupos</h3>
          <div className="leaders-grid">
            {GROUP_KEYS.map((g) => {
              const leader = allStandings(state)[g][0]
              const t = leader ? teamById[leader.teamId] : null
              return (
                <div className="leader-card" key={g}>
                  <span className="leader-card__group">Grupo {g}</span>
                  {t ? (
                    <>
                      <span className="leader-card__flag" aria-hidden="true">{t.flag}</span>
                      <strong>{t.country}</strong>
                      <span className="muted small">{leader.P} pts · {leader.J} jogos</span>
                    </>
                  ) : <span className="muted">—</span>}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

function Metric({ label, value, sub, onClick }) {
  return (
    <button className={`metric${onClick ? ' metric--link' : ''}`} onClick={onClick} disabled={!onClick}>
      <span className="metric__label">{label}</span>
      <span className="metric__value">{value}</span>
      <span className="metric__sub">{sub}</span>
    </button>
  )
}

// Determina o próximo jogo pendente conforme a fase.
function computeNext(state, teamById) {
  // grupos
  if (state.groupsConfirmed && !groupsComplete(state)) {
    const m = state.groupMatches.find((x) => !x.played)
    if (m) return { label: `Grupo ${m.group}`, home: teamById[m.home], away: teamById[m.away], tab: 'groups' }
  }
  // terceiros / repescagem
  if (groupsComplete(state) && !thirdsReady(state)) {
    const po = state.thirds.playoff
    if (po && !po.played) return { label: 'Repescagem', home: teamById[po.home], away: teamById[po.away], tab: 'thirds' }
    return { label: 'Disputa dos terceiros', home: null, away: null, tab: 'thirds', pending: true }
  }
  // mata-mata
  if (state.knockout?.started) {
    const b = buildBracket(state.knockout)
    const order = [...b.qf, ...b.sf, b.final]
    const m = order.find((x) => x.home && x.away && !x.played)
    if (m) {
      const label = m.round === 'qf' ? 'Quartas de final' : m.round === 'sf' ? 'Semifinal' : 'Final'
      return { label, home: teamById[m.home], away: teamById[m.away], tab: 'bracket' }
    }
  }
  return null
}
