# Stage 4: Economics

Status: **Capital/revenue/payback/NAV terms published and consumed.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/diversified-enterprises.ts:81-89` `ENERGY_ECONOMICS`: solar 900,000c/120,000c per acre, wind 1,400,000c/160,000c.
- `energyPaybackYears` (`:374-377`), `energyNavDeltaCentsPerAcre` (`:379-395`), `diversifiedDecommissionLiabilityCents` (`:397-405`) have live callers at `:697-699` and `diversification.ts:521,610-611`; `ENERGY_METER_PROFILES` (`:92-100`) feeds settlement. Verdict: **works**.
