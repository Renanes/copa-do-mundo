import React, { useMemo, useState } from 'react'
import { useStore } from '../store.jsx'
import { groupsComplete, thirdPlaces, singleMatchWinner } from '../logic.js'
import { SectionHead, TeamTag, ScoreEditor, Locked } from './ui.jsx'

export default function Thirds() {
  const { state, dispatch } = useStore()
  const teamById = useMemo(() => Object.fromEntries(state.teams.map((t) => [t.id, t])), [state.teams])
  const [spinning, setSpinning] = useState(false)

  if (!groupsComplete(state)) {
    const done = state.groupMatches.filter((m) => m.played).length
    return (
      <section className="view reveal">
        <SectionHead kicker="Repescagem" title="Disputa dos terceiros" />
        <Locked title="Fase de grupos em andamento">
          <p>Conclua todos os jogos da fase de grupos para liberar a disputa dos terceiros.</p>
          <p className="muted">{done}/{state.groupMatches.length || 22} jogos registrados.</p>
        </Locked>
      </section>
    )
  }

  const thirds = thirdPlaces(state) // [{group,row}]
  const thirdIds = thirds.map((t) => t.row.teamId)
  const seededId = state.thirds.seededId
  const playoff = state.thirds.playoff
  const remaining = thirdIds.filter((id) => id !== seededId)

  function drawSeed() {
    setSpinning(true)
    // pequena animação de roleta antes de fixar o sorteado
    let ticks = 0
    const iv = setInterval(() => {
      ticks++
      if (ticks > 12) {
        clearInterval(iv)
        const pick = thirdIds[Math.floor(Math.random() * thirdIds.length)]
        dispatch({ type: 'SET_THIRD_SEED', teamId: pick })
        setSpinning(false)
      } else {
        const pick = thirdIds[ticks % thirdIds.length]
        dispatch({ type: 'SET_THIRD_SEED', teamId: pick })
      }
    }, 90)
  }

  function genPlayoff() {
    dispatch({ type: 'GENERATE_PLAYOFF', remaining })
  }

  const playoffWinner = singleMatchWinner(playoff)

  return (
    <section className="view reveal">
      <SectionHead kicker="Repescagem" title="Disputa dos terceiros" />

      <p className="banner banner--info">
        Os três terceiros colocados disputam <strong>2 vagas</strong>: um é classificado por <strong>sorteio</strong> e os
        outros dois jogam a <strong>repescagem</strong> (jogo único). O vencedor é a 8ª dupla do mata-mata.
      </p>

      <div className="thirds-cards">
        {thirds.map(({ group, row }) => {
          const t = teamById[row.teamId]
          const isSeed = row.teamId === seededId
          return (
            <article key={row.teamId} className={`third-card${isSeed ? ' is-seeded' : ''}${spinning && isSeed ? ' is-spinning' : ''}`}>
              <span className="third-card__group">3º · Grupo {group}</span>
              <div className="third-card__flag" aria-hidden="true">{t?.flag}</div>
              <h3>{t?.country}</h3>
              <p className="muted small">{t?.p1} &amp; {t?.p2}</p>
              <p className="third-card__stats">{row.P} pts · SG {row.SG > 0 ? `+${row.SG}` : row.SG} · {row.GP} GP</p>
              {isSeed && <span className="badge badge--gold">✓ Classificado por sorteio</span>}
            </article>
          )
        })}
      </div>

      <div className="thirds-actions">
        <button className="btn btn--big" onClick={drawSeed} disabled={spinning}>
          🎲 {seededId ? 'Sortear novamente' : 'Sortear classificado'}
        </button>
        {seededId && !spinning && (
          <div className="manual-seed">
            <label>
              Ou definir manualmente:
              <select value={seededId} onChange={(e) => dispatch({ type: 'SET_THIRD_SEED', teamId: e.target.value })}>
                {thirdIds.map((id) => <option key={id} value={id}>{teamById[id]?.country}</option>)}
              </select>
            </label>
          </div>
        )}
      </div>

      {seededId && !spinning && (
        <div className="playoff">
          <h2 className="block-title">Repescagem · jogo único</h2>
          {!playoff && (
            <div className="playoff__cta">
              <p>Os dois terceiros restantes se enfrentam por uma vaga:</p>
              <div className="playoff__teams">
                <TeamTag team={teamById[remaining[0]]} />
                <span className="vs">VS</span>
                <TeamTag team={teamById[remaining[1]]} />
              </div>
              <button className="btn" onClick={genPlayoff}>Gerar jogo da repescagem</button>
            </div>
          )}
          {playoff && (
            <PlayoffMatch playoff={playoff} teamById={teamById} dispatch={dispatch} winner={playoffWinner} />
          )}
        </div>
      )}
    </section>
  )
}

function PlayoffMatch({ playoff, teamById, dispatch, winner }) {
  const [h, setH] = useState(playoff.homeGoals)
  const [a, setA] = useState(playoff.awayGoals)
  const [pen, setPen] = useState(playoff.penWinner)
  const home = teamById[playoff.home]
  const away = teamById[playoff.away]
  const tie = h != null && a != null && h === a
  const canSave = h != null && a != null && (!tie || pen)

  return (
    <div className="ko-match ko-match--feature">
      <div className={`ko-match__team${winner === playoff.home ? ' is-winner' : ''}`}>
        <span className="row-flag big" aria-hidden="true">{home?.flag}</span>
        <span>{home?.country}</span>
      </div>
      <div className="ko-match__center">
        <div className="ko-match__score">
          <ScoreEditor value={h} onChange={setH} />
          <span className="match-row__x">×</span>
          <ScoreEditor value={a} onChange={setA} />
        </div>
        {tie && (
          <label className="pen-select">
            Pênaltis — quem avançou?
            <select value={pen || ''} onChange={(e) => setPen(e.target.value || null)}>
              <option value="">—</option>
              <option value={playoff.home}>{home?.country}</option>
              <option value={playoff.away}>{away?.country}</option>
            </select>
          </label>
        )}
        <div className="ko-match__actions">
          {playoff.played
            ? <button className="btn btn--ghost btn--xs" onClick={() => dispatch({ type: 'CLEAR_PLAYOFF_SCORE' })}>Editar</button>
            : <button className="btn btn--xs" disabled={!canSave} onClick={() => dispatch({ type: 'SET_PLAYOFF_SCORE', homeGoals: h, awayGoals: a, penWinner: pen })}>Salvar resultado</button>}
        </div>
      </div>
      <div className={`ko-match__team${winner === playoff.away ? ' is-winner' : ''}`}>
        <span className="row-flag big" aria-hidden="true">{away?.flag}</span>
        <span>{away?.country}</span>
      </div>
      {winner && <div className="ko-match__result">✓ {teamById[winner]?.country} é a 8ª classificada</div>}
    </div>
  )
}
