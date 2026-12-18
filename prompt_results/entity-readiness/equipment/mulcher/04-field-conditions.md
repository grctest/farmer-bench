# Stage 4: Best and worst field conditions

**Stage verdict: Fully functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | weather/soil/machine read helpers are public and used by tools/observations |
| Reachable | PASS | trafficability/biomass are observable before commitment |
| Executed | PASS | Night machinery pass applies condition-driven wear/fuel/hazard |
| Effective | PASS | mud/frost/forced multipliers and cold-season factor change persisted state |
| Observable and recoverable | PASS | `trafficabilityReason`, `coverMix` window, notices with enabling tools |
| Settled and durable | PASS | condition/resale written atomically via `withRecomputedResale` |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Weather wear:** `src/farmbench/engine/machinery.ts#weatherWearMultiplier` — mud 2.5 at water fraction ≥0.85 (line 163/190–198), frozen 1.6 below 2 °C (line 161/196), forced ×1.5 when `trafficOverride` (line 173/200). `terrainFuelUplift` adds 0.15 mud / 0.05 frozen / 0.10 forced.
- **Cold wear:** `COLD_WEAR_MULTIPLIER=4` (line 167) applied in `machinery-system.ts` lines 438–439 `(freezing ? 4 : 0.5)` — cold-season wear factor 4 vs 0.5 in season; `COLD_START_UPSET_PCT=0.25`.
- **Grounding/rate:** `machineGrounded` uses `GROUNDED_CONDITION=40` (line 651, 722); `machineWorkRateFactor` returns 0 below 40, 0.8–0.9 at 40–69, 1 at ≥70 (lines 375–382). Both read persisted `machine.condition`.
- **Trafficability observation:** `soil.ts#soilTrafficabilityReason` reaches `observe-views.ts` field rows (`trafficabilityReason` line 3536; `trafficabilityByFieldId` with `trafficable`/`reason` lines 2385–2403) before the agent commits; `machinery-system.ts` derives `workWeatherContext` (line 199) and pauses frozen orders (`FROZEN_GROUND`, lines 295–303, 630–636).
- **Crop readiness observation:** `observe.ts#FieldView.coverMix` reports `forageKgHa`, stage and `terminationWindow` (lines 1097–1108), built in `observe-views.ts` (lines 3443–3449).
- **Worst-field effects live:** `applyFieldOperationCompletion` mulch branch penalises saturated/frozen/stony ground (`incorporation` ×0.8/×0.75/×0.85, compaction +0.05/+0.03, `MULCH_POOR_CONDITION` notice, lines 2103–2144); frost-paused orders are disclosed, not worn harder.
- **Evidence class:** source-verified.

## Entity-specific checks

- Best: a dry, trafficable `cover_mix` stand with biomass worth returning; N/residue credited at completion.
- Worst: mud/frost/stone/immature cover — covered by wear multipliers, `FROZEN_GROUND` pause, incorporation haircuts and the 30-day intercrop age gate (`INTERCROP_MIN_TERMINATION_AGE_DAYS=30`).
- `machineGrounded`/`machineWorkRateFactor` read persisted condition; `isTrafficable`/`soilTrafficabilityReason` reach `buildObservation`'s projection.

## Findings

- Cross-reference MULCHER-M-03: the `terminate_intercrop` tool path banks a fixed species N credit even for a low-biomass 30-day cover, unlike the biomass-scaled work-order path. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
