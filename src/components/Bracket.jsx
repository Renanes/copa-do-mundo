import React, { useMemo, useState } from 'react'
import { useStore } from '../store.jsx'
import { thirdsReady, buildBracket, knockoutQualifiers, singleMatchWinner } from '../logic.js'
import { SectionHead, ScoreEditor, Locked } from './ui.jsx'

const QUAL_LABEL = {
  A1: '1º Grupo A', A2: '2º Grupo A',
  B1: '1º Grupo B', B2: '2º Grupo B',
  C1: '1º Grupo C', C2: '2º Grupo C',
  seededThird: '3º sorteado', playoffWinner: 'Vencedor repescagem'
}

export default function Bracket() {
  const { state, dispatch } = useStore()
  const teamById = useMemo(() => Object.fromEntries(state.teams.map((t) => [t.id, t])), [state.teams])

  if (!thirdsReady(state)) {
    return (
      <section className="view reveal">
        <SectionHead kicker="Eliminatórias" title="Chaveamento do mata-mata" />
        <Locked title="Defina os 8 classificados primeiro">
          <p>Conclua a fase de grupos, sorteie o terceiro classificado e jogue a repescagem para liberar o mata-mata.</p>
        </Locked>
      </section>
    )
  }

  const ko = state.knockout
  const qualifiers = knockoutQualifiers(state)

  // ainda não montou o bracket
  if (!ko) {
    return (
      <section className="view reveal">
        <SectionHead kicker="Eliminatórias" title="Chaveamento do mata-mata" />
        <div className="draw-cta">
          <h2>8 classificados prontos</h2>
          <p className="muted">Gere o chaveamento (Quartas → Semis → Final). Você poderá ajustar os confrontos manualmente antes de começar.</p>
          <button className="btn btn--big" onClick={() => dispatch({ type: 'GENERATE_BRACKET' })}>🏆 Montar chaveamento</button>
        </div>
      </section>
    )
  }

  const bracket = buildBracket(ko)

  return (
    <section className="view view--bracket reveal">
      <SectionHead kicker="Eliminatórias · jogo único" title="Chaveamento">
        {!ko.started
          ? <>
              <button className="btn btn--ghost btn--sm" onClick={() => dispatch({ type: 'GENERATE_BRACKET' })}>↺ Refazer seeding</button>
              <button className="btn" onClick={() => dispatch({ type: 'START_KNOCKOUT' })}>▶ Iniciar mata-mata</button>
            </>
          : <span className="badge">Em andamento · sem disputa de 3º</span>}
      </SectionHead>

      {!ko.started && (
        <p className="banner banner--info">Ajuste os 8 confrontos das quartas se quiser (selecione a dupla em cada vaga). Ao iniciar, os vencedores avançam automaticamente.</p>
      )}

      <div className="bracket" role="group" aria-label="Chaveamento do torneio">
        {/* Quartas */}
        <div className="bracket__round">
          <h3 className="bracket__round-title">Quartas</h3>
          {[0, 1, 2, 3].map((i) => (
            <KOCard
              key={`qf${i}`}
              round="qf" idx={i}
              match={bracket.qf[i]}
              ko={ko} teamById={teamById} dispatch={dispatch}
              qualifiers={qualifiers}
              editableSlots={!ko.started}
            />
          ))}
        </div>

        {/* Semis */}
        <div className="bracket__round bracket__round--sf">
          <h3 className="bracket__round-title">Semifinais</h3>
          {[0, 1].map((i) => (
            <KOCard key={`sf${i}`} round="sf" idx={i} match={bracket.sf[i]} ko={ko} teamById={teamById} dispatch={dispatch} />
          ))}
        </div>

        {/* Final */}
        <div className="bracket__round bracket__round--final">
          <h3 className="bracket__round-title">Final</h3>
          <KOCard round="final" idx={0} match={bracket.final} ko={ko} teamById={teamById} dispatch={dispatch} isFinal />
          {bracket.championId && (
            <div className="bracket__champion">
              <span className="trophy" aria-hidden="true">🏆</span>
              <strong>{teamById[bracket.championId]?.country}</strong>
              <span className="muted small">{teamById[bracket.championId]?.p1} &amp; {teamById[bracket.championId]?.p2}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function slotIndexFor(round, idx, side) {
  // só quartas têm slots editáveis
  return idx * 2 + (side === 'home' ? 0 : 1)
}

function KOCard({ round, idx, match, ko, teamById, dispatch, editableSlots, qualifiers, isFinal }) {
  const [h, setH] = useState(match.homeGoals)
  const [a, setA] = useState(match.awayGoals)
  const [pen, setPen] = useState(match.penWinner)

  const homeT = teamById[match.home]
  const awayT = teamById[match.away]
  const winner = singleMatchWinner({ ...match, homeGoals: match.homeGoals, awayGoals: match.awayGoals })
  const ready = match.home && match.away
  const tie = h != null && a != null && h === a
  const canSave = ready && h != null && a != null && (!tie || pen)

  function save() {
    dispatch({ type: 'SET_KO_SCORE', round, idx, homeGoals: h, awayGoals: a, penWinner: pen })
  }
  function reopen() {
    dispatch({ type: 'CLEAR_KO_SCORE', round, idx })
    setH(match.homeGoals); setA(match.awayGoals); setPen(match.penWinner)
  }

  // Editor de slot (somente quartas, antes de iniciar)
  function SlotPicker({ side }) {
    const si = slotIndexFor(round, idx, side)
    const current = ko.slots[si]
    return (
      <select
        className="slot-picker"
        value={current || ''}
        onChange={(e) => dispatch({ type: 'SET_BRACKET_SLOT', slotIndex: si, teamId: e.target.value })}
      >
        {Object.entries(qualifiers).map(([k, id]) => (
          <option key={k} value={id}>{teamById[id]?.country} — {QUAL_LABEL[k]}</option>
        ))}
      </select>
    )
  }

  return (
    <div className={`ko-card${isFinal ? ' ko-card--final' : ''}${match.played ? ' is-played' : ''}`}>
      <div className={`ko-card__team${winner === match.home ? ' is-winner' : ''}${match.played && winner && winner !== match.home ? ' is-out' : ''}`}>
        <span className="row-flag" aria-hidden="true">{homeT?.flag || '–'}</span>
        {editableSlots
          ? <SlotPicker side="home" />
          : <span className="ko-card__name">{homeT?.country || '—'}</span>}
        {ko.started && <span className="ko-card__goals">{match.played ? match.homeGoals : ''}</span>}
      </div>
      <div className={`ko-card__team${winner === match.away ? ' is-winner' : ''}${match.played && winner && winner !== match.away ? ' is-out' : ''}`}>
        <span className="row-flag" aria-hidden="true">{awayT?.flag || '–'}</span>
        {editableSlots
          ? <SlotPicker side="away" />
          : <span className="ko-card__name">{awayT?.country || '—'}</span>}
        {ko.started && <span className="ko-card__goals">{match.played ? match.awayGoals : ''}</span>}
      </div>

      {ko.started && (
        <div className="ko-card__editor">
          {ready ? (
            match.played ? (
              <div className="ko-card__done">
                <span>{winner ? `✓ ${teamById[winner]?.country}` : '—'}{tieLabel(match)}</span>
                <button className="btn btn--ghost btn--xs" onClick={reopen}>Editar</button>
              </div>
            ) : (
              <>
                <div className="ko-card__score">
                  <ScoreEditor value={h} onChange={setH} />
                  <span className="match-row__x">×</span>
                  <ScoreEditor value={a} onChange={setA} />
                </div>
                {tie && (
                  <select className="pen-mini" value={pen || ''} onChange={(e) => setPen(e.target.value || null)} aria-label="Vencedor nos pênaltis">
                    <option value="">Pênaltis…</option>
                    <option value={match.home}>{homeT?.country} (pên)</option>
                    <option value={match.away}>{awayT?.country} (pên)</option>
                  </select>
                )}
                <button className="btn btn--xs" disabled={!canSave} onClick={save}>Salvar</button>
              </>
            )
          ) : (
            <span className="muted small">Aguardando classificados</span>
          )}
        </div>
      )}
    </div>
  )
}

function tieLabel(m) {
  if (m.played && m.homeGoals === m.awayGoals && m.penWinner) return ' · nos pênaltis'
  return ''
}
