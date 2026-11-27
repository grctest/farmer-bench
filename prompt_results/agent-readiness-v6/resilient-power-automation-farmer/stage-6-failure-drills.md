# Stage 6: Failure drills — resilient-power-automation-farmer

## Stage verdict

Partially functional (failed-asset gates and repairs live — source-verified)

## Scope

`inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, irrigation/housing tools: failed wells/pumps block irrigation, failed barns reduce usable housing, failed bins/silos raise Night shrink and repairs restore the blocked seam.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `inspect_infrastructure_asset`/`repair_infrastructure_asset` (`infrastructure`, M/A/E), `get_bin_safety_status`, irrigation/housing tools | source-verified |
| Provider schema / fallback / aliases | Fallback keys cover `assetId`, `fieldId`, `herdId`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema/cash gates; unknown asset returns `NOT_FOUND` | source-verified |
| Handler | `infrastructure-assets.ts#failedInfrastructureKinds#advanceInfrastructureNight#failedStorageSpoilageFactor` | source-verified |
| Engine mutation | Repair restores condition and clears the failed-kind gate; failed well/pump refuses irrigation, failed barn removes housing head, failed bin/silo raises shrink | source-verified |
| Scheduler / Night caller | `advanceInfrastructureNight` is called by `runNightAutomations` Night; shrink applied in `market-system.ts`/`drying.ts` Night | source-verified |
| Persisted state / invariants | Infrastructure inventory bounded by `assertInfrastructureState`; inspection/repair ids unique | source-verified |
| Observation / alert | `buildObservation.infrastructure.structures` and `get_bin_safety_status` expose condition/dust risk and enabling tools | source-verified |
| Ledger / NAV / scoring | Repair posts `repairs`/`cash` once; avoided shrink and preserved yield reach inventory/`computeNav` | source-verified |

## Positive path

A failed well blocks `irrigate_field` until `repair_infrastructure_asset` succeeds; a failed bin raises Night shrink until repaired.

## Negative / guard path

Repairing an unrelated asset does not clear a failed well; an unknown asset id or insufficient cash is rejected with no state change.

## Exact source citations

- src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds#failedStorageSpoilageFactor#advanceInfrastructureNight
- src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries
- src/farmbench/engine/market-system.ts#createMarketSystem

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
