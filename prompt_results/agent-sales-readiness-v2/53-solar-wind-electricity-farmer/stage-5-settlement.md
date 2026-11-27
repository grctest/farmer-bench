# Stage 5: Settlement

Status: **Cash/other_income posted once per site-year.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/diversified-enterprises.ts:754-896` settles each site once per year (`:762-773`), derives kWh from solar/wind (`:788-801`), applies condition derate (`:796`), pays `max(floor, metered)` (`:809-818`).
- Ledger posts cash debit / other_income credit (`:824-836`), updates cash (`:845-848`), meters export (`:881-883`). Live caller `src/farmbench/tools/registry/diversification.ts:224` (order 132). Verdict: **works**, real cash.
