# Copa do Mundo Arena — EA FC 26

Sistema web local (single-page, sem backend) para organizar e acompanhar o torneio de EA FC 26 **Copa do Mundo Arena**: 13 duplas, 3 grupos, fase dos terceiros, mata-mata e tela de campeão.

## Como rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
```

Para gerar a versão de produção:

```bash
npm run build    # gera /dist
npm run preview  # serve o build localmente
```

## Stack

- **React + Vite** (sem backend, sem banco, sem autenticação).
- Persistência automática em **localStorage** + **Exportar/Importar JSON** (backup do torneio inteiro).
  - Se rodar num ambiente sem `localStorage`, o app usa estado em memória e o aviso na barra lateral indica isso — use **Exportar** para salvar.

## Formato do torneio (fixo)

- **Fase de grupos** — turno único: Grupo A (5 duplas, 10 jogos), B (4, 6 jogos), C (4, 6 jogos) = **22 jogos**.
  - Pontuação 3/1/0. Desempate: **1) Pontos · 2) Saldo · 3) Gols pró · 4) Confronto direto · 5) Sorteio manual** (controle aparece quando há empate real).
- **Terceiros** — 1 dos 3 terceiros é classificado por **sorteio**; os outros 2 jogam a **repescagem** (jogo único). = 8 classificados.
- **Mata-mata** — Quartas (4) → Semis (2) → Final (1), jogo único, pênaltis no empate, **sem disputa de 3º lugar**.
- **Total: 30 jogos.**

## Roteiro do organizador

1. Conferir/editar as 13 duplas (aba **Duplas**).
2. **Sortear grupos** → ajustar manualmente (arrastar ou seletor) → confirmar.
3. Registrar placares da fase de grupos.
4. **Terceiros**: sortear o classificado + jogar a repescagem.
5. Montar/ajustar o **chaveamento** → jogar quartas, semis e final.
6. Coroar o **campeão**.

O app bloqueia avançar de fase enquanto a anterior não estiver completa.

## Design

Identidade própria de *broadcast HUD / arena à noite*: fundo escuro de gramado sob refletores, verde-grama elétrico + dourado (campeão) + magenta (ao vivo). Display **Anton**, corpo **Sora**, números **Chivo Mono**. Acessível: foco de teclado visível, `prefers-reduced-motion` respeitado, responsivo até mobile.
