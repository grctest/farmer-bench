# Stage 5: Bunching labour

Status: **Labour debited to cash from a live hourly constant.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `directLabourCostCents` (`src/farmbench/engine/direct-channels.ts:129-140`) called at `src/farmbench/tools/registry/market-channels.ts:949`; ledger debits `labor` and credits `cash` (`:972-998`).
- `DIRECT_LABOUR_CENTS_PER_HOUR=1800` (`:12`) has live callers at `src/farmbench/engine/automation.ts:158` and `src/farmbench/engine/diversified-enterprises.ts:494`. Verdict: **works**.
