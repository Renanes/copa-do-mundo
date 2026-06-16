import React, { createContext, useContext, useEffect, useReducer } from 'react'
import { seedTeams, uid, flagFor } from './data.js'
import { drawGroups, generateGroupMatches, blankKO, defaultBracketSlots } from './logic.js'

const STORAGE_KEY = 'copa-do-mundo-arena/v1'
const STATE_VERSION = 1

function freshState() {
  return {
    version: STATE_VERSION,
    teams: seedTeams(),
    groups: null, // { A:[], B:[], C:[] } depois do sorteio
    groupsConfirmed: false,
    groupMatches: [],
    manualOrder: { A: {}, B: {}, C: {} }, // desempate por sorteio manual
    thirds: { seededId: null, playoff: null }, // playoff: confronto único
    knockout: null, // { slots:[8], started, results:{qf,sf,final} }
  }
}

// Detecta se o localStorage funciona (não funciona em alguns artifacts).
function storageAvailable() {
  try {
    const k = '__test__'
    window.localStorage.setItem(k, '1')
    window.localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

const HAS_STORAGE = typeof window !== 'undefined' && storageAvailable()

function loadInitial() {
  if (HAS_STORAGE) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && parsed.version === STATE_VERSION) return parsed
      }
    } catch {
      /* ignora estado corrompido */
    }
  }
  return freshState()
}

function reducer(state, action) {
  switch (action.type) {
    // ---------- Duplas ----------
    case 'ADD_TEAM': {
      const t = action.team
      return {
        ...state,
        teams: [...state.teams, { ...t, id: uid('team'), flag: flagFor(t.country) }]
      }
    }
    case 'UPDATE_TEAM': {
      return {
        ...state,
        teams: state.teams.map((t) =>
          t.id === action.id ? { ...t, ...action.patch, flag: flagFor(action.patch.country ?? t.country) } : t
        )
      }
    }
    case 'REMOVE_TEAM': {
      return { ...state, teams: state.teams.filter((t) => t.id !== action.id) }
    }

    // ---------- Sorteio de grupos ----------
    case 'DRAW_GROUPS': {
      const ids = state.teams.map((t) => t.id)
      return { ...state, groups: drawGroups(ids), groupsConfirmed: false, groupMatches: [] }
    }
    case 'MOVE_TEAM_GROUP': {
      if (!state.groups) return state
      const groups = { A: [], B: [], C: [] }
      for (const g of ['A', 'B', 'C']) {
        groups[g] = state.groups[g].filter((id) => id !== action.teamId)
      }
      groups[action.toGroup] = [...groups[action.toGroup], action.teamId]
      return { ...state, groups, groupsConfirmed: false, groupMatches: [] }
    }
    case 'CLEAR_GROUPS': {
      return { ...state, groups: null, groupsConfirmed: false, groupMatches: [], thirds: { seededId: null, playoff: null }, knockout: null }
    }
    case 'CONFIRM_GROUPS': {
      return {
        ...state,
        groupsConfirmed: true,
        groupMatches: generateGroupMatches(state.groups)
      }
    }
    // Reordena os jogos dos grupos JÁ definidos (nova agenda espalhada) sem
    // refazer o sorteio e preservando os placares já lançados — o resultado é
    // casado pelo par de duplas, reorientando os gols se o mando trocar.
    case 'RESHUFFLE_GROUP_MATCHES': {
      if (!state.groups || !state.groupsConfirmed) return state
      const prevByPair = {}
      for (const m of state.groupMatches) {
        prevByPair[[m.home, m.away].sort().join('|')] = m
      }
      const groupMatches = generateGroupMatches(state.groups).map((m) => {
        const prev = prevByPair[[m.home, m.away].sort().join('|')]
        if (prev && prev.played && prev.homeGoals != null && prev.awayGoals != null) {
          const sameSide = prev.home === m.home
          return {
            ...m,
            homeGoals: sameSide ? prev.homeGoals : prev.awayGoals,
            awayGoals: sameSide ? prev.awayGoals : prev.homeGoals,
            played: true
          }
        }
        return m
      })
      return { ...state, groupMatches }
    }

    // ---------- Placares dos grupos ----------
    case 'SET_GROUP_SCORE': {
      return {
        ...state,
        groupMatches: state.groupMatches.map((m) =>
          m.id === action.id
            ? { ...m, homeGoals: action.homeGoals, awayGoals: action.awayGoals, played: true }
            : m
        )
      }
    }
    case 'CLEAR_GROUP_SCORE': {
      return {
        ...state,
        groupMatches: state.groupMatches.map((m) =>
          m.id === action.id ? { ...m, homeGoals: null, awayGoals: null, played: false } : m
        )
      }
    }
    case 'SET_MANUAL_ORDER': {
      const g = action.group
      return {
        ...state,
        manualOrder: {
          ...state.manualOrder,
          [g]: { ...(state.manualOrder[g] || {}), [action.teamId]: action.value }
        }
      }
    }

    // ---------- Fase dos terceiros ----------
    case 'SET_THIRD_SEED': {
      return { ...state, thirds: { ...state.thirds, seededId: action.teamId } }
    }
    case 'GENERATE_PLAYOFF': {
      // os dois terceiros que NÃO foram sorteados
      const remaining = action.remaining // [teamIdA, teamIdB]
      return {
        ...state,
        thirds: {
          ...state.thirds,
          playoff: {
            id: uid('po'),
            home: remaining[0],
            away: remaining[1],
            ...blankKO()
          }
        }
      }
    }
    case 'SET_PLAYOFF_SCORE': {
      return {
        ...state,
        thirds: {
          ...state.thirds,
          playoff: {
            ...state.thirds.playoff,
            homeGoals: action.homeGoals,
            awayGoals: action.awayGoals,
            penWinner: action.penWinner ?? null,
            played: true
          }
        }
      }
    }
    case 'CLEAR_PLAYOFF_SCORE': {
      return {
        ...state,
        thirds: { ...state.thirds, playoff: { ...state.thirds.playoff, ...blankKO() } }
      }
    }

    // ---------- Mata-mata ----------
    case 'GENERATE_BRACKET': {
      const slots = state.knockout?.slots && state.knockout.started
        ? state.knockout.slots
        : defaultBracketSlots(state)
      return {
        ...state,
        knockout: {
          slots,
          started: false,
          results: {
            qf: [blankKO(), blankKO(), blankKO(), blankKO()],
            sf: [blankKO(), blankKO()],
            final: blankKO()
          }
        }
      }
    }
    case 'SET_BRACKET_SLOT': {
      if (!state.knockout) return state
      const slots = [...state.knockout.slots]
      // troca: se o time já está em outro slot, faz swap para manter 8 únicos
      const existing = slots.indexOf(action.teamId)
      const prev = slots[action.slotIndex]
      slots[action.slotIndex] = action.teamId
      if (existing !== -1 && existing !== action.slotIndex) slots[existing] = prev
      return { ...state, knockout: { ...state.knockout, slots } }
    }
    case 'START_KNOCKOUT': {
      return { ...state, knockout: { ...state.knockout, started: true } }
    }
    case 'SET_KO_SCORE': {
      const { round, idx, homeGoals, awayGoals, penWinner } = action
      const results = {
        qf: state.knockout.results.qf.map((x) => ({ ...x })),
        sf: state.knockout.results.sf.map((x) => ({ ...x })),
        final: { ...state.knockout.results.final }
      }
      const payload = { homeGoals, awayGoals, penWinner: penWinner ?? null, played: true }
      if (round === 'qf') {
        results.qf[idx] = payload
        // resultado de quartas mudou -> limpa fases dependentes
        results.sf = [blankKO(), blankKO()]
        results.final = blankKO()
      } else if (round === 'sf') {
        results.sf[idx] = payload
        results.final = blankKO()
      } else {
        results.final = payload
      }
      return { ...state, knockout: { ...state.knockout, results } }
    }
    case 'CLEAR_KO_SCORE': {
      const { round, idx } = action
      const results = {
        qf: state.knockout.results.qf.map((x) => ({ ...x })),
        sf: state.knockout.results.sf.map((x) => ({ ...x })),
        final: { ...state.knockout.results.final }
      }
      if (round === 'qf') { results.qf[idx] = blankKO(); results.sf = [blankKO(), blankKO()]; results.final = blankKO() }
      else if (round === 'sf') { results.sf[idx] = blankKO(); results.final = blankKO() }
      else results.final = blankKO()
      return { ...state, knockout: { ...state.knockout, results } }
    }

    // ---------- Sistema ----------
    case 'IMPORT': {
      return action.state
    }
    case 'RESET': {
      return freshState()
    }
    default:
      return state
  }
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitial)

  useEffect(() => {
    if (!HAS_STORAGE) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* quota / indisponível */
    }
  }, [state])

  const value = { state, dispatch, hasStorage: HAS_STORAGE }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore deve ser usado dentro de StoreProvider')
  return ctx
}

// ---------- Export / Import JSON ----------
export function exportJSON(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  a.href = url
  a.download = `copa-arena-${stamp}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function parseImport(text) {
  const parsed = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.teams)) {
    throw new Error('Arquivo inválido: estrutura do torneio não reconhecida.')
  }
  // normaliza campos que podem faltar
  return {
    ...freshState(),
    ...parsed,
    version: STATE_VERSION,
    manualOrder: parsed.manualOrder || { A: {}, B: {}, C: {} }
  }
}

export { freshState }
