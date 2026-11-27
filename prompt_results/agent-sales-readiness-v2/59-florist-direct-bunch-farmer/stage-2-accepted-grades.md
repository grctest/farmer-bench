# Stage 2: Accepted grades

Status: **State-derived grade gates the sale; caller grade ignored.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `channelAcceptsGrade` (`src/farmbench/engine/direct-channels.ts:63-74`) and `isCullChannel` (`:76-81`) are called at `src/farmbench/tools/registry/market-channels.ts:542,549`.
- `directSaleEffectiveGrade` (`market-channels.ts:109-133`) reads persisted lot grade; caller `grade`/`gradeId` are in `ignoredArgs` (`:691-699`); off-grade -> `UNACCEPTED_GRADE` (`:553-589`). Verdict: **works**.
