// Regras e cálculos do torneio. Tudo puro (sem efeitos colaterais).

import { uid } from './data.js'

export const GROUP_SIZES = { A: 4, B: 4, C: 4 }
export const GROUP_KEYS = ['A', 'B', 'C']

// ---------- Sorteio dos grupos ----------
export function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Distribui os ids de duplas em A(4)/B(4)/C(4) aleatoriamente.
export function drawGroups(teamIds) {
  const s = shuffle(teamIds)
  return {
    A: s.slice(0, 4),
    B: s.slice(4, 8),
    C: s.slice(8, 12)
  }
}

// ---------- Geração de confrontos (turno único) ----------
// Agenda os jogos pelo método do círculo (round-robin): cada "rodada" é um
// emparelhamento em que nenhuma dupla se repete. Ao enfileirar rodada após
// rodada, nenhuma dupla joga 3 partidas seguidas e o nº de jogos consecutivos
// da mesma dupla fica no mínimo possível — daí "dificilmente em sequência".
// (Para grupo de 4, são 6 jogos e o mínimo inevitável é 2 transições repetidas.)
function roundRobinRounds(ids) {
  const arr = [...ids]
  if (arr.length % 2 === 1) arr.push(null) // "bye" para número ímpar de duplas
  const n = arr.length
  const half = n / 2
  const fixed = arr[0]
  let rot = arr.slice(1)
  const rounds = []
  for (let r = 0; r < n - 1; r++) {
    const line = [fixed, ...rot]
    const round = []
    for (let i = 0; i < half; i++) {
      const home = line[i]
      const away = line[n - 1 - i]
      if (home != null && away != null) round.push([home, away])
    }
    rounds.push(round)
    // rotaciona mantendo a primeira posição fixa (núcleo do método do círculo)
    rot = [rot[rot.length - 1], ...rot.slice(0, rot.length - 1)]
  }
  return rounds
}

export function generateGroupMatches(groups) {
  const matches = []
  for (const g of GROUP_KEYS) {
    const ids = groups[g] || []
    // embaralha as posições e a ordem das rodadas/jogos para variar a cada
    // sorteio, sem quebrar a propriedade do round-robin.
    const rounds = shuffle(roundRobinRounds(shuffle(ids)))
    for (const round of rounds) {
      for (const [home, away] of shuffle(round)) {
        matches.push({
          id: uid('gm'),
          group: g,
          home,
          away,
          homeGoals: null,
          awayGoals: null,
          played: false
        })
      }
    }
  }
  return matches
}

// ---------- Classificação ----------
// Estatística básica por dupla dentro de um conjunto de jogos.
function blankRow(teamId) {
  return { teamId, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, SG: 0 }
}

function accumulate(rows, matches) {
  for (const m of matches) {
    if (!m.played || m.homeGoals == null || m.awayGoals == null) continue
    const h = rows[m.home]
    const a = rows[m.away]
    if (!h || !a) continue
    h.J++; a.J++
    h.GP += m.homeGoals; h.GC += m.awayGoals
    a.GP += m.awayGoals; a.GC += m.homeGoals
    if (m.homeGoals > m.awayGoals) { h.V++; a.D++; h.P += 3 }
    else if (m.homeGoals < m.awayGoals) { a.V++; h.D++; a.P += 3 }
    else { h.E++; a.E++; h.P += 1; a.P += 1 }
  }
  for (const r of Object.values(rows)) r.SG = r.GP - r.GC
}

// Mini-tabela de confronto direto entre um subconjunto de duplas.
function headToHead(teamIds, allMatches) {
  const set = new Set(teamIds)
  const rows = {}
  teamIds.forEach((id) => (rows[id] = blankRow(id)))
  const sub = allMatches.filter((m) => set.has(m.home) && set.has(m.away))
  accumulate(rows, sub)
  return rows
}

// Classificação de um grupo, já ordenada com os critérios na ordem exigida:
// 1) Pontos 2) Saldo 3) Gols pró 4) Confronto direto 5) Ordem manual (sorteio).
export function computeStandings(teamIds, matches, manualOrder = {}) {
  const rows = {}
  teamIds.forEach((id) => (rows[id] = blankRow(id)))
  accumulate(rows, matches)
  const list = teamIds.map((id) => rows[id])

  const cmp = (a, b) => {
    if (b.P !== a.P) return b.P - a.P
    if (b.SG !== a.SG) return b.SG - a.SG
    if (b.GP !== a.GP) return b.GP - a.GP

    // Confronto direto: entre todas as duplas empatadas em P/SG/GP com a e b.
    const tied = list.filter(
      (r) => r.P === a.P && r.SG === a.SG && r.GP === a.GP
    )
    if (tied.length > 1) {
      const h2h = headToHead(tied.map((r) => r.teamId), matches)
      const ha = h2h[a.teamId]
      const hb = h2h[b.teamId]
      if (ha && hb) {
        if (hb.P !== ha.P) return hb.P - ha.P
        if (hb.SG !== ha.SG) return hb.SG - ha.SG
        if (hb.GP !== ha.GP) return hb.GP - ha.GP
      }
    }

    // Sorteio manual do organizador (menor número = melhor colocado).
    const ma = manualOrder[a.teamId] ?? 0
    const mb = manualOrder[b.teamId] ?? 0
    if (ma !== mb) return ma - mb
    return 0
  }

  return list.sort(cmp)
}

// Indica se ainda há empate "real" (não resolvido por P/SG/GP/H2H) — para
// avisar o organizador de que talvez precise do sorteio manual.
export function findUnresolvedTies(teamIds, matches) {
  const standings = computeStandings(teamIds, matches)
  const groups = []
  let bucket = []
  for (let i = 0; i < standings.length; i++) {
    const cur = standings[i]
    const prev = standings[i - 1]
    const sameKey =
      prev && cur.P === prev.P && cur.SG === prev.SG && cur.GP === prev.GP
    if (sameKey) {
      if (!bucket.length) bucket.push(prev.teamId)
      bucket.push(cur.teamId)
    } else {
      if (bucket.length > 1) groups.push(bucket)
      bucket = []
    }
  }
  if (bucket.length > 1) groups.push(bucket)
  // Mantém só os empates que o H2H não resolveu.
  return groups.filter((ids) => {
    const h2h = headToHead(ids, matches)
    const vals = ids.map((id) => `${h2h[id].P}|${h2h[id].SG}|${h2h[id].GP}`)
    return new Set(vals).size < ids.length
  })
}

// ---------- Qualificados ----------
export function groupsComplete(state) {
  return (
    state.groupMatches.length > 0 &&
    state.groupMatches.every((m) => m.played)
  )
}

// Retorna { A:[row...], B:[...], C:[...] } classificações ordenadas.
export function allStandings(state) {
  const out = {}
  for (const g of GROUP_KEYS) {
    const ids = state.groups?.[g] || []
    out[g] = computeStandings(ids, state.groupMatches, state.manualOrder?.[g] || {})
  }
  return out
}

// Os 3 terceiros colocados (por grupo).
export function thirdPlaces(state) {
  const st = allStandings(state)
  return GROUP_KEYS.map((g) => ({ group: g, row: st[g][2] })).filter((x) => x.row)
}

// Vencedor de um confronto único de mata-mata/repescagem.
export function singleMatchWinner(m) {
  if (!m || !m.played || m.homeGoals == null || m.awayGoals == null) return null
  if (m.homeGoals > m.awayGoals) return m.home
  if (m.homeGoals < m.awayGoals) return m.away
  return m.penWinner || null // empate decidido nos pênaltis
}

export function thirdsReady(state) {
  const t = state.thirds
  return !!(t?.seededId && t?.playoff?.played && singleMatchWinner(t.playoff))
}

// Os 8 classificados ao mata-mata: A1,A2,B1,B2,C1,C2, terceiro sorteado e
// vencedor da repescagem.
export function knockoutQualifiers(state) {
  const st = allStandings(state)
  const get = (g, i) => st[g]?.[i]?.teamId || null
  const playoffWinner = singleMatchWinner(state.thirds?.playoff)
  return {
    A1: get('A', 0), A2: get('A', 1),
    B1: get('B', 0), B2: get('B', 1),
    C1: get('C', 0), C2: get('C', 1),
    seededThird: state.thirds?.seededId || null,
    playoffWinner
  }
}

// Seeding padrão do bracket (8 slots), montado para evitar reencontro precoce
// de duplas do mesmo grupo. Editável manualmente antes de iniciar.
// slots[0,1]->QF1, [2,3]->QF2, [4,5]->QF3, [6,7]->QF4
export function defaultBracketSlots(state) {
  const q = knockoutQualifiers(state)
  return [
    q.A1, q.playoffWinner,
    q.C1, q.B2,
    q.B1, q.C2,
    q.A2, q.seededThird
  ]
}

// Resultado vazio de um confronto KO.
export const blankKO = () => ({
  homeGoals: null,
  awayGoals: null,
  penWinner: null,
  played: false
})

// Monta os confrontos do mata-mata a partir dos slots + resultados.
// Retorna estrutura para render: qf[4], sf[2], final, championId.
export function buildBracket(knockout) {
  if (!knockout?.slots) return null
  const s = knockout.slots
  const r = knockout.results
  const qf = [0, 1, 2, 3].map((i) => ({
    round: 'qf',
    idx: i,
    home: s[i * 2],
    away: s[i * 2 + 1],
    ...r.qf[i]
  }))
  const w = (m) => singleMatchWinner(m)

  const sf = [0, 1].map((i) => {
    const top = qf[i * 2]
    const bot = qf[i * 2 + 1]
    return {
      round: 'sf',
      idx: i,
      home: w(top),
      away: w(bot),
      ...r.sf[i]
    }
  })

  const final = {
    round: 'final',
    idx: 0,
    home: w(sf[0]),
    away: w(sf[1]),
    ...r.final
  }

  const championId = w(final)
  return { qf, sf, final, championId }
}
