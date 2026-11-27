# Stage 6: Standing

Status: **Standing hit and dominance guard are live, guard only notifies with headroom.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `customWorkStandingHit` (`src/farmbench/engine/ancillary-income.ts:172-182`) called at `src/farmbench/tools/registry/finance.ts:2346-2352` via `adjustReputation`; `postCustomWorkStanding` has a live caller at `src/farmbench/engine/custom-job-market.ts:118`.
- `ancillaryDominanceGuard` (`:190-200`) called at `:2124-2128`; when headroom remains it emits a notice only (`:2316-2332`). Verdict: **works**.
