# Stage 2 — Shock rolling

WORKS: seeded annual draw from catalog definitions with two live callers..

## What works

- `rollSupplyShocks` draws on stream `supply.shocks`, keyed by absolute day and `annual-<definition.id>`, compared to `annual_probability × frequencyMultiplier` (`src/farmbench/engine/supply-shocks.ts:216-234`).
- `advanceSupplyShocks` calls it once per year and creates records; `createSupplyShockSystem` is registered in the canonical system set (`src/farmbench/engine/systems.ts:107-114`) and market-system also advances shocks directly (`src/farmbench/engine/market-system.ts:198-223`).
- Catalog is consumed: `src/farmbench/catalog/data/supply-shocks/shocks.json` lists six input categories (fuel, fertilizer, parts, grid, bridge, broadband).

## What is broken or missing for an AI agent

- All six catalog entries are input/infrastructure categories; no `output_commodity` shock exists, so a sale-side supply shock can never be rolled.
- Seed 1 day 1 draws no shock, so a single seed-1 orientation pass cannot demonstrate a live re-quote without advancing to a rolling seed/day.

## How to fix

- Add an output-commodity category and product mapping, and a catalog definition with provenance, if sale-side shock repricing is intended; document seed-1 day-1 as a quiet opening.

## Evidence

- Source-verified: `supply-shocks.ts:216-234,257-327,330-355`; `systems.ts:107-114`; `market-system.ts:198-223`; `catalog/data/supply-shocks/shocks.json`.
- Runtime-probed: seed 1 → `[]`; seeds 10 (fuel) and 13/16/30/31/33/41/43 (fertilizer) rolled one shock each.

Lens: Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Persona: Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.
