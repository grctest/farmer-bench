# Stage 4: Two paths

Status: **Dedup by note string; divergent price sources.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- Dedup only via `note: "credits settled"` at `src/farmbench/tools/registry/advanced-systems.ts:1613`, `src/farmbench/engine/financial-lifecycle.ts:249`, `src/farmbench/engine/ecosystem-markets.ts:495`.
- Manual prices from catalog program; night paths from recorded quote / recomputed catalog price. No unique settlement id. Verdict: **works with drift risk**.
