# Stage 1: Orientation

Status: **Herd, power, digester status published; one field mislabeled.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/observe-views.ts:2556-2559` publishes digester count; `src/farmbench/tools/registry/diversification.ts:488` `get_enterprise_status`; `:585` publishes `flatRevenue`.
- Defect: `observe-views.ts:1058` reports `digesterAnnualRevenueCents: digesterNavDeltaCents()` (200,000c) instead of 1,000,000c (`src/farmbench/engine/diversified-enterprises.ts:283-284,899-905`).
