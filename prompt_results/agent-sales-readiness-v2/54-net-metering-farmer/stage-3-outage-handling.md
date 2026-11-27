# Stage 3: Outage handling

Status: **Outage persists and fuel is debited nightly to utilities/cash.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/power-system.ts:167-196` persists outage; callers `src/farmbench/engine/events.ts:666` and tool `src/farmbench/tools/registry/operations.ts:979`.
- `src/farmbench/engine/power-system.ts:232-281` burns fuel and posts utilities/cash (`:247-262`), restores grid (`:263-271`); caller `src/farmbench/engine/automation.ts:638`. Verdict: **works**.
