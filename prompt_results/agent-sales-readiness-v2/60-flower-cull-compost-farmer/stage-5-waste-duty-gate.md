# Stage 5: Waste duty gate

Status: **Duties charge real cash but have no flower-cull kind.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `WASTE_DUTY_KINDS` / `WasteDutyKind` (`src/farmbench/engine/waste-system.ts:63-89`) lists 11 kinds, none flower-cull.
- `chargeWasteDuty` (`:157-...`) has live callers at `src/farmbench/tools/registry/operations.ts:204,355`; standing hit at `waste-system.ts:328,713`. `expiredProductApplied` (`:268`) has no production caller. Verdict: **partial** (F-03).
