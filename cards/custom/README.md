# Cartas Customizadas (`cards/custom/`)

Esta pasta está reservada para a **Fase 2**, quando cartas autorais (`custom_*`) serão adicionadas sem modificar o código-fonte do motor.

## Como adicionar cartas customizadas
1. Crie um arquivo JSON nesta pasta (ex.: `custom_pack.json`) seguindo exatamente o contrato em [`../schema.json`](../schema.json).
2. Regras de ID:
   - Todos os IDs devem começar com `custom_` (ex.: `custom_martelo_divida`).
   - `namespace` deve ser `"custom"`.
3. Registre o import estático em `cards/index.ts` (ou mescle no `CardRegistry` via `mergeRegistries`) para que tanto o servidor quanto a UI web carreguem as cartas automaticamente.

## Gatilhos suportados pelo motor
- `on_play`: executado ao jogar a carta.
- `on_hit`: executado quando o ataque causa dano > 0.
- `on_defend`: executado quando usada para defender.
- `on_blocked`: executado quando o ataque é 100% bloqueado.
- `on_defend_damaged`: executado quando o defensor sofre dano mesmo defendendo (ex.: Anéis).
- `on_turn_start` / `on_turn_end`: reservados para efeitos contínuos.
