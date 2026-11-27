# Stage 5: Failure interaction — bin/silo steward farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`inspect_infrastructure_asset` / `repair_infrastructure_asset`; failed bin/silo flags, Night spoilage multiplier, shrink postings, sale-side effects and restoration without duplicate charges.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `infrastructure.ts#infrastructureToolEntries` | source-verified |
| Provider schema / fallback | asset id keys registered | source-verified |
| Dispatcher validation | Asset must exist and be failed for repair | source-verified |
| Handler | `infrastructure-assets.ts#failedStorageSpoilageFactor` (700); repair clears failure without a second charge (doc at `:467`) | source-verified |
| Engine mutation | `market-system.ts:388` folds the failed factor into `prepMultiplier` for the one shrink formula | source-verified |
| Scheduler / Night caller | `market-system.ts` Night pass posts shrink once | source-verified |
| Persisted state / invariants | `assertInfrastructureState` checks condition/failure | source-verified |
| Observation / alert | `get_bin_safety_status` exposes failure and enabling tool | source-verified |
| Ledger / NAV / scoring | Shrink removes inventory and posts a loss; repair posts one priced charge | source-verified |

## Positive path

Repairing a failed structure restores the normal spoilage multiplier at the next Night tick, ending excess shrink.

## Negative / guard path

A failed structure multiplies shrink until repaired; the factor is applied once inside the canonical formula, not as a second posting.

## Exact source citations

- `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `#assertInfrastructureState`
- `src/farmbench/engine/market-system.ts:386-388`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; the failed-asset link has one Night caller and one shrink writer.
