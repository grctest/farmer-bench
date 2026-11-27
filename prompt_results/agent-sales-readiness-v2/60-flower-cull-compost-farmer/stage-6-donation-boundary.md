# Stage 6: Donation boundary

Status: **FAIL: cull is not an unsound grade, so donation can grant standing.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `UNSOUND_LOT_GRADES` (`src/farmbench/engine/food-safety.ts:408-416`) contains unsound/spoiled/rotten/unsafe/rejected/condemned/contaminated — not `cull` or `rotted`.
- `lotConsumptionBlock` (`:437-475`) therefore passes a cull lot with traceability; `donate` at `src/farmbench/tools/registry/community.ts:1266-1316` grants `standingGain: 8` (`:1297-1315`). Verdict: **standing mint** (F-04).
