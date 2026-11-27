# Stage 6: Export path

Status: **Two export tools settle metered kWh; absence claim is stale.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/tools/registry/diversification.ts:245,310` both call `settlePowerExport` (`:272,:331`), registered in `diversificationToolEntries` (`:92`) spread at `src/farmbench/tools/registry.ts:187`.
- `src/farmbench/engine/power-system.ts:464-585` posts cash/other_income (`:532-544`), zeroes meter, guards repeats (`:501-521,564-572`); meter filled by `src/farmbench/engine/diversified-enterprises.ts:881-883`. Lien gate at `diversification.ts:75-88`. Verdict: **works**.
