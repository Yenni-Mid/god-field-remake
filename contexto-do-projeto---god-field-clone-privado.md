# Contexto do Projeto: God Field Clone (Uso Privado)

## 1. Visão Geral

Recriação privada do jogo de cartas/combate por turnos **God Field**, voltada exclusivamente para partidas entre amigos (sem publicação online, monetização ou distribuição pública). O objetivo é reproduzir fielmente o núcleo de regras clássicas (armas, defesas, milagres, elementos, status e Guardiões) e permitir a adição fácil de **cartas autorais (custom)** via arquivos de dados, sem alterar o código-fonte do motor.

---

## 2. Objetivos e Restrições

* **Uso:** Privado (LAN, VPN/Tailscale ou servidor local leve).
* **Motor Desacoplado:** A lógica de combate, turnos e efeitos deve ficar totalmente separada da interface gráfica (UI) e da camada de rede.
* **Data-Driven:** Todas as cartas (oficiais e customizadas) devem seguir o mesmo schema JSON baseado em tags e gatilhos, evitando `if/else` específicos por carta.
* **Testabilidade:** Regras complexas (reflexão, empilhamento de defesa, status e dano letal) devem ser cobertas por testes unitários automatizados.
* **Escopo Inicial (Vertical Slice):**
  1. Partida 1v1 (depois escalar para 4+ jogadores em sala).
  2. Atributos básicos: Físico, Fogo, Água, Madeira, Terra, Luz, Trevas.
  3. Status principais (ex.: Frio/Febre, Veneno, Silêncio).
  4. Loop completo: Compra -> Escolha de Ação/Ataque -> Reação/Defesa -> Resolução -> Próximo Turno.
  5. Suporte a `cards/official/` e `cards/custom/`.

---

## 3. Stack e Arquitetura Sugerida

* **Linguagem:** TypeScript (compartilhando tipos entre motor, servidor e cliente).
* **Servidor Multiplayer:** Node.js + WebSocket (`ws` ou `socket.io`) com estado autoritativo no host.
* **Cliente Web:** Vite + React (ou HTML/TS simples inicialmente para validar rápido no navegador embutido).
* **Testes:** Vitest ou Jest para o motor de regras.

### Estrutura de Diretórios

```text
godfield-private/
├── engine/              # Motor de regras puro (sem dependências de UI/rede)
│   ├── types.ts         # Interfaces de Estado, Jogador, Carta, Efeito
│   ├── combat.ts        # Resolução de ataque vs. defesa, elementos e reflexão
│   ├── status.ts        # Aplicação e decaimento de status por turno
│   └── deck.ts          # Embaralhamento, compras e validação de cartas
├── cards/
│   ├── schema.json      # Contrato de validação das cartas
│   ├── official/        # Cartas clássicas (namespace: off_*)
│   └── custom/          # Cartas autorais (namespace: custom_*)
├── server/              # Salas privadas, convite por código e sync via WebSocket
├── web/                 # Interface de jogo (mão, HP/MP/Ouro, log de combate)
└── tests/               # Testes unitários e simulações com bots aleatórios
```

---

## 4. Schema de Dados para Cartas (Referência)

```json
{
  "id": "custom_martelo_divida",
  "name": "Martelo da Dívida",
  "namespace": "custom",
  "type": "weapon",
  "element": "earth",
  "mpCost": 3,
  "power": 10,
  "target": "single_enemy",
  "tags": ["physical", "economy_damage"],
  "triggers": [
    {
      "event": "on_hit",
      "effect": "drain_gold_or_hp",
      "value": "final_damage"
    }
  ],
  "description": "Se acertar, o alvo perde Ouro igual ao dano sofrido. Se não tiver Ouro suficiente, o restante vira dano direto no HP."
}
```

### Gatilhos (`triggers`) Base do Motor

* `on_play`: executado imediatamente ao usar a carta.
* `on_hit`: executado se o ataque causar dano > 0 (após defesas).
* `on_defend`: executado quando o jogador escolhe defender com esta carta.
* `on_blocked`: executado se o ataque for 100% defendido.
* `on_turn_start` / `on_turn_end`: efeitos contínuos (status, maldições na mão).

---

## 5. Catálogo Inicial de Cartas Customizadas (`cards/custom/`)

### Armas & Ataques

* **Espada do Eco (`custom_espada_eco`):** Fogo/Trevas. Dano moderado; se o oponente defender completamente (`on_blocked`), o atacante recupera 50% do MP gasto.
* **Lança de Vácuo (`custom_lanca_vacuo`):** Sem elemento. Ignora bônus elementais da defesa do alvo, mas tem chance de se descartar junto com 1 carta aleatória da mão do atacante.
* **Martelo da Dívida (`custom_martelo_divida`):** Terra. Dano alto; converte o dano final em perda de Ouro (o excedente vira dano no HP).

### Defesas & Contra-Ataques

* **Escudo Espelho Rachado (`custom_escudo_rachado`):** Luz. Reflete 100% de ataques mágicos/elementais, mas **dobra** o dano recebido de ataques físicos puros.
* **Manto de Fumaça (`custom_manto_fumaca`):** Reduz qualquer dano pela metade e embaralha a mão do defensor de volta no baralho, comprando a mesma quantidade.
* **Armadura de Espinhos de Vidro (`custom_espinhos_vidro`):** Bloqueio alto de uso único; se a defesa for >= ataque, devolve a diferença como dano verdadeiro ao atacante.

### Milagres & Feitiços

* **Imposto de Guerra (`custom_imposto_guerra`):** Todos os jogadores pagam taxa fixa em Ouro; quem não puder pagar entrega 1 carta aleatória para o jogador mais pobre.
* **Troca Equivalente (`custom_troca_equivalente`):** Troca HP e MP atuais com um alvo escolhido por 2 turnos (ou permanentemente com custo alto de MP).
* **Dado do Destino (`custom_dado_destino`):** Milagre barato que aplica um status aleatório em *todos* os jogadores da sala.
* **Selo de Silêncio (`custom_selo_silencio`):** Trevas. Impede o alvo de usar cartas do tipo `miracle` no próximo turno.

### Itens de Suporte & Economia

* **Bolsa Furada (`custom_bolsa_furada`):** Pode ser usada em si mesmo (compra 2 cartas) ou jogada na mão do oponente (ele perde 1 de Ouro por turno até descartá-la usando uma ação).
* **Poção de Adrenalina (`custom_pocao_adrenalina`):** Cura pouco HP, mas permite combinar 2 armas no mesmo ataque neste turno.
* **Contrato de Mercenário (`custom_contrato_mercenario`):** Gasta Ouro em vez de MP para invocar um Guardião temporário por 1 turno.

---

## 6. Regras de Ouro e Balanceamento

1. **Evitar softlocks:** Toda carta de caos global ou troca de recursos deve ter custo de MP coerente ou chance de falha para não impedir o fim da partida.
2. **Testar com bots:** Criar um script que simule 1.000 turnos aleatórios usando `cards/official/` + `cards/custom/` para detectar loops infinitos (ex.: reflexão infinita entre dois escudos).
3. **Ordem de implementação sugerida para o Antigravity:**
   * Passo 1: Criar `engine/types.ts` e `cards/schema.json`.
   * Passo 2: Implementar `engine/combat.ts` com testes unitários (`tests/combat.test.ts`).
   * Passo 3: Adicionar um pack mínimo de cartas oficiais + as cartas customizadas acima.
   * Passo 4: Criar o servidor WebSocket de salas privadas em `server/`.
   * Passo 5: Construir a UI mínima em `web/` e testar fluxos de turno no navegador.