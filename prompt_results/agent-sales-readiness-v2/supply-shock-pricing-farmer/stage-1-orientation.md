# Stage 1 — Orientation

WORKS: active shocks and re-quotes are exposed before purchase via get_input_market..

## What works

- `get_input_market` returns `activeShocks` plus a per-product quote with `priceMultiplier`, `shockIds`, `priceShockEvents`, `rationingPct` and `substitutes` (`src/farmbench/tools/registry/markets.ts:1450-1499`; `src/farmbench/tools/registry/market-input-quote.ts:54-144`).
- `buildObservation` carries `supplyShocks` into the diesel quote (`src/farmbench/engine/observe.ts:200-210`) and `get_observation` is registered (`src/farmbench/tools/registry/observe.ts:305-323`).

## What is broken or missing for an AI agent

- There is no dedicated observation field listing active shock ids/categories; the agent must call `get_input_market` to see them. On a cold open with no shocks, seed 1 rolls none on day 1 (runtime probe below), so orientation shows a flat input market.

## How to fix

- Project `activeSupplyShocks(...)` into ` Observation` with an `enablingTool: get_input_market` hint so a text-only planner sees shocks without guessing the tool.

## Evidence

- Source-verified: `src/farmbench/tools/registry/markets.ts:1450-1499`, `src/farmbench/tools/registry/market-input-quote.ts:54-144`, `src/farmbench/engine/observe.ts:200-210`.
- Runtime-probed: `rollSupplyShocks({seed:"1", definitions:[fertilizer 0.08, fuel 0.05], yearIndex:0, day:1})` returned `[]`; seeds 10/13/16/30/31/33/41/43 did roll a shock (isolated-call harness).

Lens: Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Persona: Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.
