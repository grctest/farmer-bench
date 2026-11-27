# Stage 6: Failure drills — resilient-power automation farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Failed wells/pumps blocking irrigation, failed barns reducing housing, failed bins/silos increasing Night shrink, and repairs restoring the exact blocked seam.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, irrigation/housing tools | source-verified |
| Provider schema / fallback | Asset id / structure id keys registered | source-verified |
| Dispatcher validation | Asset must exist; repair requires cash | source-verified |
| Handler | `engine/infrastructure-assets.ts#failedInfrastructureKinds`, `#failedStorageSpoilageFactor` (700) | source-verified |
| Engine mutation | Repair restores condition without a second charge (`infrastructure-assets.ts:467` doc + caller) | source-verified |
| Scheduler / Night caller | `market-system.ts:388` applies `failedStorageSpoilageFactor` to Night shrink; `:411` applies `siloHeatingRisk` | source-verified |
| Persisted state / invariants | `assertInfrastructureState` validates condition/failure flags | source-verified |
| Observation / alert | `get_bin_safety_status` and `buildObservation` publish heating/shrink risk with enabling tools | source-verified |
| Ledger / NAV / scoring | Shrink removes inventory and posts one loss; repaired structures stop future shrink | source-verified |

## Positive path

Repairing a failed bin restores the un-failed spoilage multiplier at the next Night tick, ending duplicate shrink.

## Negative / guard path

A failed well/pump blocks irrigation until repair; a failed silo increases shrink through the single shared factor.

## Exact source citations

- `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds`, `#failedStorageSpoilageFactor`, `#assertInfrastructureState`
- `src/farmbench/engine/market-system.ts:388,411`
- `src/farmbench/engine/drying.ts#grainNightShrinkLoss`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; the failure→shrink→repair seam has one writer and live callers.
