# Stage 2 — Setback

See [README.md](README.md). This stage asks whether drift setback scales from wind speed/direction rather than a fixed label number.

## What works

- `src/farmbench/engine/weather.ts#driftSetbackDistanceM` (`:1252-1263`) returns `baseBufferM + max(0, windMs - 5) * 6` — continuous in wind speed and now **wired** in three live paths: `src/farmbench/engine/crop-operations.ts:587-590` (spray efficacy), `src/farmbench/engine/crop-interventions.ts:239-245` (complaints), `src/farmbench/engine/bees.ts:856` (apiary drift).
- A seed-1 probe found wind up to 11.9 m/s (convective gusts at `weather.ts:365-376`), so the `windMs - 5` term has real dynamic range; the old "always zero above 5" condition is resolved.
- A spray ticket's explicit `effectData.bufferM` supersedes the label value (`crop-interventions.ts:240-243`), and the fallback schema exposes `bufferM`, `distanceToSensitiveM`, `driftSetbackM` and `windMs` on `spray_field`.

## What is broken / missing for an agent

1. The label gate itself still uses a **static** buffer. `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (`:101-187`) reads `CROP_PROTECTION_LABELS[productId].bufferM` via `checkApplicationLabel`/`bufferMet`; `driftSetbackDistanceM` is not called there. Wind-scaled setback only reaches efficacy/complaint settlement, so the agent's pre-spray `BUFFER` decision sees a fixed number.
2. `applySprayLabelChecks` does not populate `distanceToSensitiveM` from `nearestSensitiveNeighbour` (it computes a bearing/direction delta at `:128-149` but never a distance), so the `BUFFER` refusal short-circuits and cannot fire in `standard`. [[lat.md/compliance-trade#Application label checks]]
3. The agent cannot see the computed `effectiveSetbackM` before spraying; it is only implicit in settlement.

## How to fix

- Call `driftSetbackDistanceM` inside `applySprayLabelChecks` with `baseBufferM = label.bufferM` and the resolved `weather.windMs`; populate `distanceToSensitiveM` from `nearestSensitiveNeighbour` and compare against the wind-scaled setback.
- Return `effectiveSetbackM`, `distanceToSensitiveM`, and `windMs/mph` in the `spray_field` preview/tool data so the agent can express the decision.

## Related

[Stage 4](stage-4-spray-decision.md) covers whether the computed setback can actually hold a work order.
