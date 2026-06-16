import React, { useState } from 'react'
import { useStore } from '../store.jsx'
import { COUNTRIES, flagFor } from '../data.js'
import { SectionHead, Modal } from './ui.jsx'

function emptyForm() {
  return { p1: '', p2: '', country: '' }
}

export default function Teams() {
  const { state, dispatch } = useStore()
  const { teams } = state
  const [editing, setEditing] = useState(null) // id ou 'new'
  const [form, setForm] = useState(emptyForm())
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState(null)

  const locked = state.groupsConfirmed

  const usedCountries = new Set(
    teams.filter((t) => t.id !== editing).map((t) => t.country)
  )

  function openNew() {
    setForm(emptyForm())
    setEditing('new')
    setError('')
  }
  function openEdit(t) {
    setForm({ p1: t.p1, p2: t.p2, country: t.country })
    setEditing(t.id)
    setError('')
  }

  function save() {
    if (!form.p1.trim() || !form.p2.trim()) return setError('Informe os dois jogadores.')
    if (!form.country) return setError('Escolha uma seleção.')
    if (usedCountries.has(form.country)) return setError('Essa seleção já está em uso por outra dupla.')
    if (editing === 'new') {
      dispatch({ type: 'ADD_TEAM', team: { p1: form.p1.trim(), p2: form.p2.trim(), country: form.country } })
    } else {
      dispatch({ type: 'UPDATE_TEAM', id: editing, patch: { p1: form.p1.trim(), p2: form.p2.trim(), country: form.country } })
    }
    setEditing(null)
  }

  return (
    <section className="view view--teams reveal">
      <SectionHead kicker="Inscrições" title="Duplas do torneio">
        <span className="count-badge">{teams.length} duplas</span>
        {!locked && <button className="btn" onClick={openNew} disabled={teams.length >= 15}>+ Nova dupla</button>}
      </SectionHead>

      {locked && (
        <p className="banner banner--info">
          Os grupos já foram confirmados — você ainda pode <strong>editar</strong> os dados das duplas
          (jogadores e seleção), mas adicionar ou remover duplas continua travado para manter a integridade da tabela.
          Limpe os grupos na aba <strong>Grupos</strong> para alterar a composição.
        </p>
      )}

      <div className="team-grid">
        {teams.map((t, i) => (
          <article className="team-card" key={t.id} style={{ '--i': i }}>
            <div className="team-card__flag" aria-hidden="true">{t.flag || flagFor(t.country)}</div>
            <div className="team-card__main">
              <h3 className="team-card__country">{t.country}</h3>
              <p className="team-card__players">{t.p1} <span className="amp">&amp;</span> {t.p2}</p>
            </div>
            <div className="team-card__actions">
              <button className="icon-btn" onClick={() => openEdit(t)} aria-label={`Editar ${t.country}`}>✎</button>
              {!locked && (
                <button className="icon-btn icon-btn--danger" onClick={() => setRemoving(t)} aria-label={`Remover ${t.country}`}>🗑</button>
              )}
            </div>
            <span className="team-card__num">{String(i + 1).padStart(2, '0')}</span>
          </article>
        ))}
      </div>

      {teams.length !== 12 && (
        <p className="banner banner--warn">
          O formato oficial usa <strong>12 duplas</strong> (3 grupos de 4). No momento há {teams.length}.
        </p>
      )}

      <Modal
        open={!!editing}
        title={editing === 'new' ? 'Nova dupla' : 'Editar dupla'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setEditing(null)}>Cancelar</button>
            <button className="btn" onClick={save}>Salvar</button>
          </>
        }
      >
        <div className="form-grid">
          <label className="field">
            <span>Jogador 1</span>
            <input value={form.p1} onChange={(e) => setForm({ ...form, p1: e.target.value })} placeholder="Nome" autoFocus />
          </label>
          <label className="field">
            <span>Jogador 2</span>
            <input value={form.p2} onChange={(e) => setForm({ ...form, p2: e.target.value })} placeholder="Nome" />
          </label>
          <label className="field field--full">
            <span>Seleção</span>
            <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
              <option value="">— escolher —</option>
              {COUNTRIES.map((c) => (
                <option key={c.name} value={c.name} disabled={usedCountries.has(c.name)}>
                  {c.flag} {c.name}{usedCountries.has(c.name) ? ' (em uso)' : ''}
                </option>
              ))}
            </select>
          </label>
          {form.country && (
            <div className="field--full preview-flag">
              <span aria-hidden="true">{flagFor(form.country)}</span> {form.country}
            </div>
          )}
        </div>
        {error && <p className="form-error">{error}</p>}
      </Modal>

      <Modal
        open={!!removing}
        title="Remover dupla?"
        onClose={() => setRemoving(null)}
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setRemoving(null)}>Cancelar</button>
            <button className="btn btn--danger" onClick={() => { dispatch({ type: 'REMOVE_TEAM', id: removing.id }); setRemoving(null) }}>Remover</button>
          </>
        }
      >
        {removing && <p>Remover <strong>{removing.country}</strong> ({removing.p1} &amp; {removing.p2})?</p>}
      </Modal>
    </section>
  )
}
