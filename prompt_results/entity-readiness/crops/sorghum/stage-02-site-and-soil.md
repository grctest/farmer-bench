# Stage 2 — Site and soil: best and worst ground (`sorghum`)

Gate result: **Partially functional**. Soil texture/pH/trafficability/compaction/stone and per-field rain are live and visible before commitment, and mulch credit includes sorghum, but the advertised cross-crop pathogen memory and the stubble flag are not live.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| Texture-driven soil creation and daily flux; field capacity/wilting point/infiltration | `src/farmbench/engine/soil.ts#createSoil`, `#updateSoilWithFlux`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm` | source-verified | Effective |
| Soil-class yield multiplier read at planting settlement | `src/farmbench/engine/crop-completion.ts:489`; `src/farmbench/engine/soil-grading.ts:335` | source-verified | Effective |
| `phQualityFactor` (1 in pH 6–7, →0.7 at 5/8) reaches crop quality | `src/farmbench/engine/soil.ts:687-694`; consumed `agronomy.ts:1301-1303` | source-verified | Effective |
| `isTrafficable`/`soilTrafficabilityReason` gate fieldwork and are published by `get_field_status` | `soil.ts:462,630`; `observability.ts:253,269` | source-verified | Reachable, Observable |
| Compaction/stone load and per-field rain/hail published before commitment | `observability.ts:270-271,274-278`; `src/farmbench/engine/weather.ts#fieldWeather`, `hailDamageForField` | source-verified | Observable |
| `MULCH_BONUS_CROPS` includes `sorghum`; bonus reaches persisted `field.establishmentBonusPct` | `src/farmbench/engine/timing-curves.ts:825-835`; `crop-completion.ts:569-570,732`; `crop-operations.ts:1262-1267`; invariant `state/invariants-foundation.ts:92-93` | source-verified | Effective, Settled |
| Rotation memory applies: same-crop penalty, soybean/alfalfa/cover bonus, pathogen+weed pressure | `src/farmbench/engine/crop-quality.ts:330-361`; live in `agronomy.ts:1311-1329` (managementQuality) | source-verified | Effective |
| **Preceding small grain / sorghum does NOT raise pathogen pressure** — `rotationPathogenPressure` counts only `record.cropId === cropId`; `ROTATION_INTERVAL_YEARS.sorghum = 1` | `crop-quality.ts:567-589`, `:525-538` | source-verified | Effective |
| **`stubble_crop` / `storage_sensitive` flags are dead** — validated in schema, zero engine readers | `sorghum.json:72`; `schemas.ts:221-223` | source-verified | Effective |
| `refinedRotationQualityFactor` is consumed at agronomy tick (managementQuality), not only at harvest | `agronomy.ts:1313-1321` | source-verified | Effective |

## Full trace

1. **Public tool/action + schema.** `get_field_status` (`observability.ts:182-338`, `field_ids[]`, `cursor`, `limit`, `include_zones`) exposes `texture`, `soilClass`, `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, `waterFilledPoreSpace`, `trafficabilityReason`, `stoneLoad`, `compaction`, `rainMmLast24h/48h`, `seasonPrecipMm`, `drainage`, `limeStatus`, `fieldHistory` (`:250-324`). `set_tillage_system` and `record_crop_plan` publish the management seam (`src/farmbench/engine/tillage-policy.ts`, `src/farmbench/engine/crop-plan.ts`).
2. **Registration/availability.** Single registration each; `get_field_status` phase `'*'`. Work-order tools carrying `till` are phase-gated by `isToolAvailableInPhase`/`availableToolsForState` (`registry.ts:498-517`, `registry-types.ts:118`).
3. **Handler.** `describeManagementZoneSeam`, `waterBudgetFor`, `soilTrafficabilityReason`, `effectiveDrainageCoefficientMmPerDay` in `observability.ts` build the row; `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts`) applies residue retention on till passes.
4. **Engine mutation.** Per tick, `createAgronomySystem` (`agronomy.ts#createAgronomySystem`) recomputes soil water/quality; `establishmentBonusPct` is persisted on the field at planting (`crop-completion.ts:569-570,732`) and on later passes (`crop-operations.ts:1262-1267`). Soil pH/nutrients move through `applyNutrients`/`applyLime` (`soil.ts:636,672`).
5. **Scheduler/Night caller.** Field work binds a machine/operator or queues via `createWorkOrder`/`maybeActivateCropWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `src/farmbench/tools/work-order-label-checks` sibling `registry-work-order-activation.ts#maybeActivateCropWorkOrder`); the scheduler runs in `systems.ts:166` `createSchedulerSystem`.
6. **Persisted state + invariants.** `FieldState.soil`, `soilClass`, `compaction`, `stoneLoad`, `establishmentBonusPct` (`src/farmbench/engine/state/field-state.ts:154`), `fieldHistory`; invariants `assertStateInvariants` (`invariants.ts:89`) and `assertCoverageInvariants`/`invariants-foundation.ts:92-93`.
7. **Observation/alert.** `buildObservation` (`observe.ts`) plus `get_field_status`; `soilTrafficabilityReason` yields a specific blocked reason and the work-order path emits `NO_TILL_FORBIDS_TILL`/`UNTRAFFICABLE` codes.
8. **Ledger/NAV settlement.** Soil N/P/K/compaction/stone feed the environmental-quality NAV adjustment (CHANGELOG, committed-artifact; source `scoring.ts` + `soil-grading.ts:335`), and yield quality reaches lot value at harvest.
9. **Exact symbols.** `soil.ts#createSoil`, `#waterStress`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason`, `#applyLime`, `soil-grading.ts#soilClassYieldMultiplier`, `tillage-policy.ts#tillagePolicyFor`, `timing-curves.ts#MULCH_BONUS_CROPS`, `crop-quality.ts#refinedRotationQualityFactor`, `#rotationPathogenPressure`, `#ROTATION_INTERVAL_YEARS` — source-verified.

## Gate assessment

- **Exposed:** pass (soil status tools and work orders are single-registered).
- **Reachable:** pass — an agent can read trafficability/soil before committing and choose ground.
- **Executed:** pass for soil physics/tillage/mulch; no caller for the flags or cross-crop pathogen claim.
- **Effective:** partial — pH, texture, trafficability, mulch and same-crop rotation are live; preceding small-grain pressure and stubble-residue handling are not.
- **Observable/recoverable:** pass for raw soil state; `get_field_status` does not publish a computed "sorghum vs corn on this site" comparison, so the drought-hedge role is not decision-visible.
- **Settled/durable:** pass — persisted field state survives ticks; `fieldHistory` survives the year roll.
- **Repeatable/economical:** technically pass; economic ranking of sites not verifiable (no runtime probe).

Stage verdict: **Partially functional** — soil and rotation partially live; stubble flag and cross-crop pathogen memory dead. Findings F-04, F-12.
