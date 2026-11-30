# Gate 1 — Triggerable and reachable (planters and seeding)

Every omission, delay, wrong setup, contamination and failure for all three planters is reachable through public planting, configuration, maintenance or Night paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Planting orders bind planter plus tractor; windows and frost checked at planning | `src/farmbench/tools/registry-work-order-planting.ts` planting entry; `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingFrostStandFails`, `#outsideCatalogWindowWarning` |
| Registration/availability | Underpowered/wrong implement refused before binding | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `IMPLEMENT_INCOMPATIBLE` in `src/farmbench/core/errors.ts` |
| Handler | Power/capability/option validation with factory-option resolution | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#resolveFactoryOptions`, `#factoryOptionCapabilityMismatch` |
| Engine mutation | Seed error and emergence penalty derive from calibration state | `src/farmbench/engine/calibration.ts#planterSeedErrorPct`, `#UNCALIBRATED_SEED_ERROR_PCT`, `#seedRateErrorPct`, `#unevenEmergencePenaltyPct` |
| Scheduler/Night caller | Night applies calibration consequences and settles fire/spill | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyCalibrationConsequences` (local) |
| Persisted state | Seed rate per acre from catalog populations | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` |
| Observation/alert | Planting deadlines and frost warnings surface pre-commit | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`, `#plantingFrostStandFails` |
| Recovery action | Calibration, cleaning, repair, reseed/replant, custom hire reachable | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry`; `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | Incompatible binding refused with explicit code at activation | `src/farmbench/tools/registry/work-order-planning.ts` activation path, `IMPLEMENT_INCOMPATIBLE` |
| Ledger/NAV settlement | Seed consumption and order effects post through ledger/scoring | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
