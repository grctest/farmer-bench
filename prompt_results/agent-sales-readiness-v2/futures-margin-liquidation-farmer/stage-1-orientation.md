# Stage 1 — Orientation

WORKS: futures tools, margin rates and cash are published before entry..

## What works

- `buy_futures` and `close_position` are registered market tools (`tools/registry/markets.ts:837-960,980-1045`); their descriptions publish the 8% initial and 6% maintenance rates.
- `FUTURES_INITIAL_MARGIN_RATE = 0.08`, `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06`, `FUTURES_CARRY_BPS_PER_DAY = 0.6`, `FUTURES_CONVERGENCE_DAYS = 120` (`engine/markets.ts:88-101`) with prompt-compatible aliases (`:109-111`).
- Observation includes buyer standing and cash-flow views (`observe.ts:2280`, `observe-views.ts:713`).

## What is broken or missing for an AI agent

- No dedicated observation field reports open position ids, margin posted, or unrealized P&L; the agent must know a tool call to inspect its hedge.

## How to fix

- Project `market.positions` (id, side, entry, mark, margin, unrealized) into `Observation` with an enabling tool hint.

## Evidence

- Source-verified: `tools/registry/markets.ts:837-1045`; `engine/markets.ts:88-111`; `observe.ts:2280`.

Lens: Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

Persona: Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.
