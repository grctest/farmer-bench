# 6. Currency reconciliation — finance deltas vs `buildObservation`

**Verdict: PARTIAL (runtime-probed; defect is latent on the live path).**

## Contract / docs

`lat.md/finance.md#Night settlement` — NAV follows a terminal-basis rule; `lat.md/tools.md#Observations` — NAV reaches the agent through the observation.

## Evidence

- **runtime-probed** — seed-1 before/after `buildObservation`: cash `10000000→10100000`, debt `0→100000`, NAV `35181000→35181000`. The emitted `financeDelta` was exactly `{cashCents:100000, debtCents:100000}` — every currency delta equals the field difference; no fabricated NAV move on the live path.
- **source-verified + runtime-probed** — `src/farmbench/engine/observe.ts:2817-2822` computes `navCents: (current.navCents ?? 0) - (previous.navCents ?? 0)`; `Observation.finance.navCents` is optional at `observe.ts:1820`. A hand-built observation with one side undefined returns `financeDelta.navCents === -500` (runtime-probed), a movement that never happened. `buildObservation` always populates NAV (`observe.ts:2567-2569`) and `applyObservability` leaves `finance` untouched, so this is latent for dispatcher callers (finding OD-01).

## What works

The live `get_observation` delta path reconciles cash, debt, operating line and NAV exactly to the before/after full observations.

## What is broken / missing

The `?? 0` fallback fabricates a currency delta whenever a producer supplies an observation without `navCents`; `observationDelta` is exported publicly (`src/farmbench/public/engine-core.ts:113`).

## Fix

Emit a `navCents` delta only when both sides are numbers (or make `navCents` required in `Observation.finance`), and add a unit test asserting no `navCents` key when either side is absent.
