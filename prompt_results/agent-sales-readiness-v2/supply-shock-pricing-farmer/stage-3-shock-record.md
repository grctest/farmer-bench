# Stage 3 — Shock record

WORKS: category-specific record with magnitude, duration, severity and substitutes..

## What works

- `createSupplyShockRecord` validates year/day, draws an in-band duration from `supply.shocks`, clamps severity to [0,1] and persists `priceMultiplier`, `rationingPct`, `substitutes`, and optional `affectedProductIds` (`src/farmbench/engine/supply-shocks.ts:21-70`).
- `expireSupplyShocks` retires records by their own end date (`:96-105`) and `advanceSupplyShocks` appends deduplicated start/expiry notices (`:593-630`).

## What is broken or missing for an AI agent

- `severity` is stored but does not scale `priceMultiplier` or `rationingPct`; magnitude comes straight from the catalog, so two shocks of different severity quote identically if their catalog rows match.

## How to fix

- Either fold severity into the re-quote/rationing helpers or document it explicitly as a descriptive observation field only.

## Evidence

- Source-verified: `supply-shocks.ts:21-70,96-105,593-630`.
- Runtime-probed: fertilizer definition with severity 0.6 produced `{category:"fertilizer", priceMultiplier:1.8, rationingPct:75, substitutes:["manure"], expiresYearIndex:0, expiresDay:57}` from start day 1.

Lens: Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Persona: Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.
