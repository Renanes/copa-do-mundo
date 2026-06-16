import React, { useMemo, useState } from 'react'
import { useStore } from '../store.jsx'
import { GROUP_KEYS, GROUP_SIZES, computeStandings, findUnresolvedTies, groupsComplete } from '../logic.js'
import { SectionHead, TeamTag, ScoreEditor, Modal } from './ui.jsx'

export default function Groups() {
  const { state, dispatch } = useStore()
  const teamById = useMemo(() => Object.fromEntries(state.teams.map((t) => [t.id, t])), [state.teams])
  const [confirmDraw, setConfirmDraw] = useState(false)
  const [dragId, setDragId] = useState(null)

  const groups = state.groups
  const confirmed = state.groupsConfirmed

  const sizesOk = groups && GROUP_KEYS.every((g) => groups[g].length === GROUP_SIZES[g])
  const allPlaced = groups && GROUP_KEYS.reduce((s, g) => s + groups[g].length, 0) === state.teams.length

  // ---------- Sem grupos: CTA de sorteio ----------
  if (!groups) {
    return (
      <section className="view reveal">
        <SectionHead kicker="Fase de grupos" title="Sorteio dos grupos" />
        <div className="draw-cta">
          <div className="draw-cta__viz" aria-hidden="true">
            <span className="orb orb--a">A</span>
            <span className="orb orb--b">B</span>
            <span className="orb orb--c">C</span>
          </div>
          <h2>Distribua as {state.teams.length} duplas</h2>
          <p className="muted">3 grupos com 4 duplas cada (A, B e C). O sorteio é aleatório e você pode ajustar manualmente depois.</p>
          <button className="btn btn--big" disabled={state.teams.length !== 12} onClick={() => dispatch({ type: 'DRAW_GROUPS' })}>
            🎲 Sortear grupos
          </button>
          {state.teams.length !== 12 && <p className="form-error">É preciso ter exatamente 12 duplas (atualmente {state.teams.length}).</p>}
        </div>
      </section>
    )
  }

  function onDrop(g) {
    if (dragId) { dispatch({ type: 'MOVE_TEAM_GROUP', teamId: dragId, toGroup: g }); setDragId(null) }
  }

  return (
    <section className="view reveal">
      <SectionHead kicker="Fase de grupos" title={confirmed ? 'Grupos & Classificação' : 'Ajuste dos grupos'}>
        <button className="btn btn--ghost btn--sm" onClick={() => setConfirmDraw(true)}>🎲 Refazer sorteio</button>
        {!confirmed && (
          <button className="btn" disabled={!sizesOk || !allPlaced} onClick={() => dispatch({ type: 'CONFIRM_GROUPS' })}>
            ✓ Confirmar e gerar jogos
          </button>
        )}
        {confirmed && (
          <>
            <button
              className="btn btn--ghost btn--sm"
              title="Gera uma nova ordem dos jogos mantendo os grupos e os placares já lançados"
              onClick={() => dispatch({ type: 'RESHUFFLE_GROUP_MATCHES' })}
            >🔀 Reordenar jogos</button>
            <button className="btn btn--ghost btn--sm" onClick={() => dispatch({ type: 'CLEAR_GROUPS' })}>↺ Refazer grupos</button>
          </>
        )}
      </SectionHead>

      {!confirmed && (
        <p className={`banner ${sizesOk ? 'banner--info' : 'banner--warn'}`}>
          {sizesOk
            ? 'Tamanhos corretos (4/4/4). Arraste duplas entre os grupos ou use o seletor, e confirme para gerar os 18 jogos.'
            : 'Ajuste os tamanhos para 4 duplas em cada grupo (A, B e C) antes de confirmar. Arraste as duplas ou use o seletor em cada uma.'}
        </p>
      )}

      {/* Colunas de grupos (drag & drop + seletor) */}
      <div className="groups-cols">
        {GROUP_KEYS.map((g) => {
          const ids = groups[g]
          const ok = ids.length === GROUP_SIZES[g]
          return (
            <div
              key={g}
              className={`group-col${dragId ? ' is-droptarget' : ''}`}
              onDragOver={(e) => { if (!confirmed) e.preventDefault() }}
              onDrop={() => !confirmed && onDrop(g)}
            >
              <div className="group-col__head">
                <h3>Grupo {g}</h3>
                <span className={`pill ${ok ? 'pill--ok' : 'pill--warn'}`}>{ids.length}/{GROUP_SIZES[g]}</span>
              </div>
              <ul className="group-col__list">
                {ids.map((id) => {
                  const t = teamById[id]
                  if (!t) return null
                  return (
                    <li
                      key={id}
                      className="group-chip"
                      draggable={!confirmed}
                      onDragStart={() => setDragId(id)}
                      onDragEnd={() => setDragId(null)}
                    >
                      <TeamTag team={t} />
                      {!confirmed && (
                        <label className="group-chip__move">
                          <span className="sr-only">Mover {t.country} para</span>
                          <select
                            value={g}
                            onChange={(e) => dispatch({ type: 'MOVE_TEAM_GROUP', teamId: id, toGroup: e.target.value })}
                          >
                            {GROUP_KEYS.map((k) => <option key={k} value={k}>Grupo {k}</option>)}
                          </select>
                        </label>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>

      {confirmed && (
        <>
          <GroupStandings state={state} teamById={teamById} dispatch={dispatch} />
          <GroupFixtures state={state} teamById={teamById} dispatch={dispatch} />
        </>
      )}

      <Modal
        open={confirmDraw}
        title="Refazer o sorteio?"
        onClose={() => setConfirmDraw(false)}
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setConfirmDraw(false)}>Cancelar</button>
            <button className="btn" onClick={() => { dispatch({ type: 'DRAW_GROUPS' }); setConfirmDraw(false) }}>Sortear de novo</button>
          </>
        }
      >
        <p>Um novo sorteio descarta a distribuição atual{confirmed ? ' e os jogos/placares já registrados' : ''}.</p>
      </Modal>
    </section>
  )
}

function GroupStandings({ state, teamById, dispatch }) {
  return (
    <div className="standings-wrap">
      <h2 className="block-title">Classificação ao vivo</h2>
      <div className="standings-grid">
        {GROUP_KEYS.map((g) => {
          const ids = state.groups[g]
          const rows = computeStandings(ids, state.groupMatches, state.manualOrder[g] || {})
          const ties = findUnresolvedTies(ids, state.groupMatches)
          return (
            <div className="standings-card" key={g}>
              <h3>Grupo {g}</h3>
              <table className="standings">
                <thead>
                  <tr>
                    <th className="ta-l">#</th><th className="ta-l">Dupla</th>
                    <th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const t = teamById[r.teamId]
                    const cls = i === 0 ? 'qual-1' : i === 1 ? 'qual-2' : i === 2 ? 'qual-3' : ''
                    return (
                      <tr key={r.teamId} className={cls}>
                        <td className="ta-l pos">{i + 1}</td>
                        <td className="ta-l">
                          <span className="row-flag" aria-hidden="true">{t?.flag}</span>
                          <span className="row-country">{t?.country}</span>
                        </td>
                        <td className="num strong">{r.P}</td>
                        <td className="num">{r.J}</td>
                        <td className="num">{r.V}</td>
                        <td className="num">{r.E}</td>
                        <td className="num">{r.D}</td>
                        <td className="num">{r.GP}</td>
                        <td className="num">{r.GC}</td>
                        <td className="num">{r.SG > 0 ? `+${r.SG}` : r.SG}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="legend">
                <span className="dot dot--1" /> 1º e <span className="dot dot--2" /> 2º classificam ·
                <span className="dot dot--3" /> 3º vai à disputa
              </p>
              {ties.length > 0 && <ManualTiebreak group={g} ties={ties} teamById={teamById} state={state} dispatch={dispatch} />}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Painel de desempate por sorteio manual (critério 5).
function ManualTiebreak({ group, ties, teamById, state, dispatch }) {
  return (
    <div className="tiebreak">
      <p className="tiebreak__title">⚖ Empate a decidir no sorteio manual</p>
      {ties.map((ids, k) => (
        <div className="tiebreak__group" key={k}>
          <p className="muted small">Defina a ordem (1 = melhor) entre as duplas empatadas:</p>
          {ids.map((id) => (
            <label className="tiebreak__row" key={id}>
              <span className="row-flag" aria-hidden="true">{teamById[id]?.flag}</span>
              <span>{teamById[id]?.country}</span>
              <input
                type="number" min="1" max={ids.length}
                className="score-input score-input--xs"
                value={state.manualOrder[group]?.[id] ?? ''}
                onChange={(e) => dispatch({ type: 'SET_MANUAL_ORDER', group, teamId: id, value: e.target.value === '' ? 0 : parseInt(e.target.value, 10) })}
                aria-label={`Ordem de ${teamById[id]?.country}`}
              />
            </label>
          ))}
        </div>
      ))}
    </div>
  )
}

function GroupFixtures({ state, teamById, dispatch }) {
  const done = state.groupMatches.filter((m) => m.played).length
  const total = state.groupMatches.length
  return (
    <div className="fixtures-wrap">
      <div className="block-title-row">
        <h2 className="block-title">Jogos da fase de grupos</h2>
        <span className="progress-pill">{done}/{total} jogos</span>
      </div>
      {GROUP_KEYS.map((g) => (
        <div className="fixtures-group" key={g}>
          <h3 className="fixtures-group__head">Grupo {g}</h3>
          <ul className="match-list">
            {state.groupMatches.filter((m) => m.group === g).map((m) => (
              <MatchRow key={m.id} m={m} teamById={teamById} dispatch={dispatch} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function MatchRow({ m, teamById, dispatch }) {
  const [h, setH] = useState(m.homeGoals)
  const [a, setA] = useState(m.awayGoals)
  const home = teamById[m.home]
  const away = teamById[m.away]
  const canSave = h != null && a != null

  function save() {
    if (!canSave) return
    dispatch({ type: 'SET_GROUP_SCORE', id: m.id, homeGoals: h, awayGoals: a })
  }
  function reopen() {
    // reabre para edição mantendo os gols digitados (sai da classificação até salvar de novo)
    dispatch({ type: 'CLEAR_GROUP_SCORE', id: m.id })
  }

  return (
    <li className={`match-row${m.played ? ' is-played' : ''}`}>
      <div className="match-row__side match-row__side--home">
        <span className="match-row__country">{home?.country}</span>
        <span className="row-flag" aria-hidden="true">{home?.flag}</span>
      </div>
      <div className="match-row__score">
        <ScoreEditor value={h} onChange={setH} />
        <span className="match-row__x">×</span>
        <ScoreEditor value={a} onChange={setA} />
      </div>
      <div className="match-row__side match-row__side--away">
        <span className="row-flag" aria-hidden="true">{away?.flag}</span>
        <span className="match-row__country">{away?.country}</span>
      </div>
      <div className="match-row__actions">
        {m.played
          ? <button className="btn btn--ghost btn--xs" onClick={reopen}>Editar</button>
          : <button className="btn btn--xs" disabled={!canSave} onClick={save}>Salvar</button>}
      </div>
    </li>
  )
}
