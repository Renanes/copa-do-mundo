# Copa do Mundo Arena — Sistema de Gerenciamento de Torneio (EA FC 26)

## O que construir

Um sistema **web local (roda no navegador, single-page)** para organizar e acompanhar um torneio de EA FC 26 chamado **Copa do Mundo Arena**. É de uso de **uma única pessoa** (o organizador), sem backend. Todo o estado é persistido no navegador.

> **Importante sobre persistência:** se este projeto for rodar como artifact da Claude.ai, `localStorage`/`sessionStorage` **não funcionam** — nesse caso use estado em memória (React state) e ofereça **exportar/importar JSON** como forma de salvar. Se for rodar fora da Claude.ai (build local, `vite`, etc.), use `localStorage` normalmente e **também** exportar/importar JSON como backup. Implemente exportar/importar JSON de qualquer forma — é o backup do torneio inteiro.

## Stack sugerida

- React + Vite (app local, `npm run dev`).
- Sem backend, sem banco de dados, sem autenticação.
- Persistência: `localStorage` + export/import JSON.
- **Siga a skill `frontend-design` que está no diretório do projeto.** O design não pode parecer template genérico. Veja a seção "Direção visual" abaixo.

---

## Formato do torneio (regras fixas — não inventar)

São **13 duplas**, cada dupla controla **uma seleção**. Formato inspirado na Copa do Mundo.

### Fase de grupos
- **3 grupos**: Grupo A com **5 duplas**, Grupo B com **4 duplas**, Grupo C com **4 duplas**.
- **Turno único** (ida apenas): cada dupla joga uma vez contra cada outra do seu grupo.
  - Grupo A: 10 jogos. Grupo B: 6 jogos. Grupo C: 6 jogos. **Total: 22 jogos.**
- Pontuação: **vitória = 3, empate = 1, derrota = 0.**
- **Critérios de desempate da classificação, nesta ordem:** 1) Pontos; 2) Saldo de gols; 3) Gols pró; 4) Confronto direto (se aplicável entre as duplas empatadas); 5) Sorteio manual (o organizador decide — deixe um controle para isso).

### Classificação para o mata-mata (8 duplas no total)
- Avançam direto: **1º e 2º de cada grupo** = 6 duplas.
- Os **3 terceiros colocados** disputam as **2 vagas restantes** assim:
  1. **1 dos terceiros passa por sorteio** (botão de sorteio que escolhe 1 entre os 3 terceiros e o classifica direto).
  2. Os **2 terceiros restantes jogam uma repescagem** (jogo único). O vencedor é a 8ª dupla classificada.
- **Total de classificados ao mata-mata: 8.**

### Mata-mata (jogo único em todas as fases)
- **Quartas de final**: 4 jogos.
- **Semifinais**: 2 jogos.
- **Final**: 1 jogo.
- **NÃO há disputa de 3º lugar.** Só interessa o campeão.
- Em jogo único: se empatar, o organizador registra o resultado dos pênaltis (campo simples de "quem avançou").

### Contagem total de jogos
Grupos (22) + Repescagem dos terceiros (1) + Quartas (4) + Semis (2) + Final (1) = **30 jogos.**

### Chaveamento do mata-mata
Cruzamento padrão de Copa para evitar que duplas do mesmo grupo se reencontrem cedo, quando possível. Sugestão de seeding pela colocação: distribua 1ºs colocados como cabeças de chave nas quartas, e cruze com 2ºs/terceiros do lado oposto. O organizador deve poder **ajustar o chaveamento manualmente** antes de iniciar o mata-mata.

---

## Dados pré-carregados (seed inicial)

O sistema deve **já vir com estas 13 duplas cadastradas** ao abrir pela primeira vez (o usuário ainda pode editar/cadastrar/remover).

| # | Dupla | Seleção |
|---|-------|---------|
| 1 | Ryan + Davi Borges | França |
| 2 | Yago Matias + Felipão | Alemanha |
| 3 | Menor L + Miguel Larangeira | Brasil |
| 4 | Emanoel Host + Davi Cunha | Uruguai |
| 5 | Big Z + Geleia | Espanha |
| 6 | Yago Negão + Caique | Bélgica |
| 7 | Franklin + TK | Inglaterra |
| 8 | Ruan + Emanuel | Argentina |
| 9 | Batgol + GR | Holanda |
| 10 | Davi + Davi Linhares | Portugal |
| 11 | Iran Prates + Diogo Novinho | Turquia |
| 12 | João Host + Colchão | Marrocos |
| 13 | Cauã Silva + Biel Lopes | Croácia |

> Seleções disponíveis no total (para edição/cadastro): França, Alemanha, Brasil, Uruguai, Espanha, Bélgica, Inglaterra, Argentina, Holanda, Portugal, Turquia, Marrocos, Croácia, Suécia, Noruega. (Suécia e Noruega ficam de fora do seed, mas disponíveis caso o organizador troque alguma seleção.)

---

## Funcionalidades obrigatórias

1. **Cadastro de jogadores/duplas**
   - Listar, adicionar, editar e remover duplas.
   - Cada dupla: 2 nomes de jogadores + 1 seleção (escolhida de uma lista) + um campo de bandeira/emoji opcional.
   - Validar: não permitir duas duplas com a mesma seleção.

2. **Sorteio dos grupos**
   - Botão **"Sortear grupos"** que distribui as 13 duplas aleatoriamente em A(5)/B(4)/C(4).
   - **Permitir ao organizador mover duplas entre grupos manualmente** (arrastar/soltar ou seletor) depois do sorteio. Esta é uma exigência: o sorteio é aleatório mas editável.
   - Botão para refazer o sorteio.

3. **Tabela de jogos da fase de grupos**
   - Gerar automaticamente todos os confrontos de cada grupo (turno único).
   - Para cada jogo: registrar **placar** (gols de cada dupla). Marcar jogo como concluído.
   - Recalcular a classificação automaticamente conforme os placares entram.

4. **Classificação por grupo**
   - Tabela ao vivo: P, J, V, E, D, GP, GC, SG (com os critérios de desempate na ordem definida).
   - Destacar visualmente 1º e 2º (classificados diretos) e o 3º (em disputa).

5. **Fase dos terceiros**
   - Listar os 3 terceiros colocados.
   - Botão **"Sortear classificado"** que escolhe 1 dos 3 aleatoriamente e o classifica.
   - Gerar a **repescagem** entre os 2 restantes (jogo único, com placar e desempate por pênaltis se preciso).

6. **Chaveamento do mata-mata**
   - Gerar bracket de 8 (Quartas → Semis → Final) com visual de chaveamento.
   - Permitir ajuste manual do chaveamento antes de começar.
   - Registrar resultados; vencedores avançam automaticamente.
   - Campo de pênaltis para empates em jogo único.
   - **Sem disputa de 3º lugar.**

7. **Tela de Campeão**
   - Ao concluir a final, exibir a dupla campeã com a seleção, de forma celebrativa (é o ponto alto — caprichar no momento visual).

8. **Painel geral / dashboard**
   - Visão do estado do torneio: fase atual, jogos pendentes vs. concluídos, próximos jogos.

9. **Persistência e backup**
   - Salvar estado automaticamente (localStorage quando disponível).
   - **Exportar JSON** (baixar o torneio inteiro) e **Importar JSON** (restaurar). Obrigatório.
   - Botão **"Resetar torneio"** com confirmação.

---

## Fluxo do organizador (a ordem que o app deve guiar)

1. Conferir/editar as 13 duplas.
2. Sortear grupos → ajustar manualmente se quiser → confirmar.
3. Jogar a fase de grupos, registrando placares.
4. Quando os grupos terminarem: sortear o 3º classificado + jogar a repescagem.
5. Montar/ajustar o chaveamento de 8 → jogar quartas, semis, final.
6. Coroar o campeão.

O app deve impedir avançar de fase enquanto a anterior não estiver completa (ex.: não montar mata-mata com jogos de grupo pendentes), mostrando o que falta.

---

## Direção visual (seguir a skill frontend-design)

**Leia e siga `frontend-design/SKILL.md` do projeto.** Não entregue o visual genérico de IA (creme + serifa + terracota; preto + verde-ácido; jornal com hairlines). Faça escolhas próprias para *este* tema.

Brief do tema para ancorar o design:
- **Assunto concreto:** torneio de videogame de futebol entre amigos numa "arena". Energia de transmissão esportiva / chaveamento de Copa, mas com identidade própria — não copiar a marca FIFA/EA nem usar logos oficiais.
- **Público:** o organizador e os 26 participantes acompanhando. Tom competitivo, vibrante, divertido.
- **Trabalho da tela principal:** deixar claro em que fase o torneio está e qual o próximo jogo.
- **Signature element:** pense em algo memorável e temático — por exemplo o **bracket/chaveamento como peça central** com tratamento visual forte, ou a tela de campeão. Gaste a ousadia em um lugar só e mantenha o resto disciplinado.
- Requisitos de qualidade: responsivo até mobile, foco de teclado visível, `prefers-reduced-motion` respeitado.
- Bandeiras das seleções podem ser emojis de bandeira (🇫🇷 🇩🇪 🇧🇷 ...) para dar cor sem depender de assets.

Defina paleta (4–6 hex nomeados), par tipográfico (display com personalidade + corpo legível + utilitária para números/placar), e um conceito de layout antes de codar, exatamente como a skill pede.

---

## Critérios de aceite

- As 13 duplas vêm pré-carregadas corretamente.
- Sorteio de grupos funciona e é editável manualmente (A=5, B=4, C=4).
- Os 22 jogos de grupo são gerados e a classificação recalcula sozinha com os desempates na ordem certa.
- Fase dos terceiros: 1 sorteado + repescagem de 1 jogo → 8 classificados.
- Bracket de 8 (quartas/semis/final), jogo único, com pênaltis no empate, sem 3º lugar.
- Tela de campeão ao final.
- Export/Import JSON e reset funcionam.
- Visual claramente intencional, seguindo a skill — não um template padrão.
