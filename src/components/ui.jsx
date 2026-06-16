import React, { useEffect, useRef } from 'react'
import { flagFor } from '../data.js'

// Pílula de seleção com bandeira.
export function TeamTag({ team, compact = false }) {
  if (!team) return <span className="team-tag team-tag--empty">— a definir —</span>
  return (
    <span className={`team-tag${compact ? ' team-tag--compact' : ''}`}>
      <span className="team-tag__flag" aria-hidden="true">{team.flag || flagFor(team.country)}</span>
      <span className="team-tag__body">
        <span className="team-tag__country">{team.country}</span>
        {!compact && <span className="team-tag__players">{team.p1} &amp; {team.p2}</span>}
      </span>
    </span>
  )
}

// Modal acessível simples (fecha no ESC, foco preso ao abrir).
export function Modal({ open, title, onClose, children, footer }) {
  const ref = useRef(null)

  // Mantém sempre o onClose mais recente sem re-disparar os efeitos abaixo.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Foco inicial: só quando o modal ABRE (não a cada re-render),
  // senão digitar no formulário tiraria o foco do input.
  useEffect(() => {
    if (open) ref.current?.focus()
  }, [open])

  // Fecha no ESC enquanto aberto.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current?.() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.() }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <div className="modal__head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">✕</button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  )
}

// Cartão de aviso/bloqueio de fase.
export function Locked({ title, children }) {
  return (
    <div className="locked">
      <div className="locked__icon" aria-hidden="true">🔒</div>
      <h3>{title}</h3>
      <div className="locked__body">{children}</div>
    </div>
  )
}

// Cabeçalho de seção.
export function SectionHead({ kicker, title, children }) {
  return (
    <header className="section-head">
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <h1 className="section-title">{title}</h1>
      </div>
      {children && <div className="section-head__actions">{children}</div>}
    </header>
  )
}

// Placar editável (entrada de gols) reutilizável.
export function ScoreEditor({ value, onChange, disabled }) {
  return (
    <input
      type="number"
      min="0"
      max="99"
      inputMode="numeric"
      className="score-input"
      value={value ?? ''}
      disabled={disabled}
      onChange={(e) => {
        const v = e.target.value
        onChange(v === '' ? null : Math.max(0, Math.min(99, parseInt(v, 10) || 0)))
      }}
      aria-label="Gols"
    />
  )
}
