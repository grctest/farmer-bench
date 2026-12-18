# Gate 2 — Immediate and stateful

**Verdict: Fully functional** (for every chain that Gate 1 proves reachable).

Each reachable trigger's first material effect is a persisted `FarmState` mutation, not a notice or a returned number. The tuple below is shared by all rows; the row table names the first mutation.

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `manage_storage`, `sell_spot`, `sell_direct`, `deliver_to_coop` (see Gate 1). |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` (phase + domain + state gates). |
| Handler | `createPlantingWorkOrder`, `createHarvestWorkOrder`, `createSprayWorkOrder`, `dryBatch`, sale handlers. |
| Engine mutation | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`, `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/markets.ts#sellSpotLot`. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/market-system.ts#createMarketSystem` (Night shrink). |
| Persisted state | `field.cropStand`, `field.fieldHistory`, `inventory[]`, `dryingBatches`, `elevator.settlements`, `ledger.postings`, `finance.cashCents`. |
| Observation/alert | See Gate 6. |
| Recovery action | See Gate 7. |
| Buyer/disposal gate | See Gate 8. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`. |
| Evidence class | source-verified. |

## First persisted mutation per chain

| Chain | First material effect | Exact symbol |
|---|---|---|
| Wrong planting window | Stand created with a discounted `plantingFitness` (and 0.7 final-planting void factor), persisted on `field.cropStand`. | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/crop-zones.ts#plantZone` |
| Late planting → frost | Stand stage/`deathCause` and quality ledger change through the shared kill verdict. | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`; `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Skipped harvest | Stand persists with `stage: mature` and, at Night, `shatterPct`. | `src/farmbench/engine/phenology.ts#advanceCropStandTick` |
| Wet harvest | Lot minted with `moisturePct`, `wetHoldingHours: 0`, `wetHoldingLimitHours: 48`. | `src/farmbench/engine/crop-completion-harvest.ts#withWetHoldingClockAtHarvest` |
| Hot bin | `wetHoldingHours` grows every phase; at Night a `SILO_HEATING` notice and a heating bushel loss post for `bu` lots. | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/market-system.ts#createMarketSystem` |
| Overheated dryer | Lot `grade: 'heat_damaged'`, `heatDamageShare`, `heatDamageApplied` stamped and `valueCents` cut. | `src/farmbench/tools/registry/storage.ts#dryBatch`; `src/farmbench/engine/drying.ts#dryGrainLot` |
| Sclerotinia | `stand.infectionPressure` persisted by the agronomy pass; harvest stamps `diseasePressure`/`sprayedProtectant` in the lot's `harvestReport` and a disease grade. | `src/farmbench/engine/crop-zones.ts#cropWeatherStress`; `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` |
| Mycotoxin / sample | Sale resolves `effectiveGradeForLot` to `sample` from persisted moisture/hours/temperature. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Splits / foreign material | *No first effect exists*: no writer. | Gate 1 |

## Notes

- Notices alone are not counted. The `SILO_HEATING` notice is paired with a real posted heating loss (`postMarketRealizedLoss(..., 'heating', ...)`) for `bu` lots; for `lb` dry-bean lots it is not emitted at all.
- The wet-holding-limit notice is paired with a growing `wetHoldingHours` value that later drives the sale-side mycotoxin grade, so it is stateful even on the `lb` path.
