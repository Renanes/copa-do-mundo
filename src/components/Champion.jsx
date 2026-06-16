import React, { useMemo } from 'react'
import { useStore } from '../store.jsx'
import { buildBracket } from '../logic.js'
import { SectionHead, Locked } from './ui.jsx'

export default function Champion({ go }) {
  const { state } = useStore()
  const teamById = useMemo(() => Object.fromEntries(state.teams.map((t) => [t.id, t])), [state.teams])
  const bracket = buildBracket(state.knockout)
  const championId = bracket?.championId
  const champion = championId ? teamById[championId] : null

  if (!champion) {
    return (
      <section className="view reveal">
        <SectionHead kicker="O grande momento" title="Campeão" />
        <Locked title="Ainda não há campeão">
          <p>Conclua a final do mata-mata para coroar a dupla campeã da Copa do Mundo Arena.</p>
          <button className="btn" onClick={() => go('bracket')}>Ir para o mata-mata</button>
        </Locked>
      </section>
    )
  }

  // finalista derrotado
  const final = bracket.final
  const runnerUpId = championId === final.home ? final.away : final.home
  const runnerUp = teamById[runnerUpId]

  return (
    <section className="view view--champion">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 40 }).map((_, i) => <span key={i} style={{ '--n': i }} />)}
      </div>

      <div className="champion-stage">
        <p className="champion-kicker">Copa do Mundo Arena · EA FC 26</p>
        <div className="champion-trophy" aria-hidden="true">🏆</div>
        <p className="champion-label">CAMPEÃ</p>
        <div className="champion-flag" aria-hidden="true">{champion.flag}</div>
        <h1 className="champion-country">{champion.country}</h1>
        <p className="champion-players">{champion.p1} <span className="amp">&amp;</span> {champion.p2}</p>

        <div className="champion-final">
          <span className="champion-final__score">
            {final.homeGoals} <span className="match-row__x">×</span> {final.awayGoals}
          </span>
          <span className="muted">
            Final contra {runnerUp?.country} {runnerUp?.flag}
            {final.homeGoals === final.awayGoals && final.penWinner ? ' (nos pênaltis)' : ''}
          </span>
        </div>
      </div>
    </section>
  )
}
