// Dados base do torneio: seleções disponíveis e seed das 12 duplas.

// Mapa seleção -> bandeira (emoji). Inglaterra usa a flag da England (St. George).
export const COUNTRIES = [
  { name: 'França', flag: '🇫🇷' },
  { name: 'Alemanha', flag: '🇩🇪' },
  { name: 'Brasil', flag: '🇧🇷' },
  { name: 'Uruguai', flag: '🇺🇾' },
  { name: 'Espanha', flag: '🇪🇸' },
  { name: 'Bélgica', flag: '🇧🇪' },
  { name: 'Inglaterra', flag: '🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}' },
  { name: 'Argentina', flag: '🇦🇷' },
  { name: 'Holanda', flag: '🇳🇱' },
  { name: 'Portugal', flag: '🇵🇹' },
  { name: 'Turquia', flag: '🇹🇷' },
  { name: 'Marrocos', flag: '🇲🇦' },
  { name: 'Croácia', flag: '🇭🇷' },
  { name: 'Suécia', flag: '🇸🇪' },
  { name: 'Noruega', flag: '🇳🇴' }
]

export const flagFor = (country) =>
  COUNTRIES.find((c) => c.name === country)?.flag ?? '🏳️'

// As 12 duplas pré-carregadas (seed inicial).
const SEED = [
  { p1: 'Ryan', p2: 'Davi Borges', country: 'França' },
  { p1: 'Yago Matias', p2: 'Felipão', country: 'Alemanha' },
  { p1: 'Menor L', p2: 'Miguel Larangeira', country: 'Brasil' },
  { p1: 'Emanoel Host', p2: 'Davi Cunha', country: 'Uruguai' },
  { p1: 'Big Z', p2: 'Geleia', country: 'Espanha' },
  { p1: 'Yago Negão', p2: 'Caique', country: 'Bélgica' },
  { p1: 'Franklin', p2: 'TK', country: 'Inglaterra' },
  { p1: 'Ruan', p2: 'Emanuel', country: 'Argentina' },
  { p1: 'Batgol', p2: 'GR', country: 'Holanda' },
  { p1: 'Davi', p2: 'Davi Linhares', country: 'Portugal' },
  { p1: 'Iran Prates', p2: 'Diogo Novinho', country: 'Turquia' },
  { p1: 'João Host', p2: 'Colchão', country: 'Marrocos' }
]

let _id = 0
export const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${(_id++).toString(36)}`

export const seedTeams = () =>
  SEED.map((t, i) => ({
    id: `team_${i + 1}`,
    p1: t.p1,
    p2: t.p2,
    country: t.country,
    flag: flagFor(t.country)
  }))
