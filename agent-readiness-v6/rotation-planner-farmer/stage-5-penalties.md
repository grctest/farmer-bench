# Stage 5 — Penalties — rotation-planner

## Stage verdict

Partially functional.

## Scope

Trace tight-rotation pathogen/weed factors, root-crop intervals, continuous-corn ceilings and acre-weighted zone penalties into daily quality, biological yield, harvest grade and lot value; verify field/zone parity and no double application.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | plant/harvest tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `zones`, `cropId` admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, `createPlantingWorkOrder`/`createHarvestWorkOrder` | Enforced | source-verified |
| Handler | `rotationPathogenPressure`/`rotationWeedPressure` `crop-quality.ts:512,:537`; `continuousCornFactorForHistory` `yield.ts:62` | Real consumers | source-verified |
| Engine mutation | quality/yield factors applied in `agronomy.ts` and `yield.ts` | Mutates | source-verified |
| Scheduler / Night caller | `runScheduler`, `applyCropWorkOrderCompletion` | Runs | source-verified |
| Persisted state / invariants | graded lots, `assertStateInvariants` | Guarded | source-verified |
| Observation | zone alerts via `buildZoneAlerts` | Observable | source-verified |
| Ledger / NAV / scoring | `settledLotPriceCents` engine-derived at all crop outlets | Settled | source-verified |

## Positive path

`refinedRotationQualityFactor` (`crop-quality.ts:275`) is applied at `agronomy.ts:1242`; `rotationPathogenPressure`/`rotationWeedPressure` are used inside `crop-quality.ts:304-305`; `continuousCornFactorForHistory` is consumed at `yield.ts:85`; and `zonedRotationPenaltyFactor` is applied at `agronomy.ts:1246`. Tight rotations degrade daily quality and biological yield on live paths.

## Negative / guard path

`rotationPenaltyForZone` (`crop-zones.ts:957`) reads `zoneHistories`, but no gameplay writer populates `field.zoneHistories` from zone harvests (harvests update `zone.priorCropHistory`), so the acre-weighted zone penalty seam can be bypassed. No double application was proven either way.

## Exact citations

- `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (`:275`)
- `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` (`:512`)
- `src/farmbench/engine/yield.ts#continuousCornFactorForHistory` (`:62`)
- `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` (`:368`)
- `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone` (`:957`)
- `src/farmbench/engine/agronomy.ts` (`:1242`, `:1246`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| R-07 | Medium | `field.zoneHistories` has no writer from zone harvests, so zoned rotation penalty is unwired. |
