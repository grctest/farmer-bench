# Gate 5 — Persistent

**Verdict: Partially functional.**

Failed stands, rotation pressure, hot-bin clocks, sample-grade lots, drying batches and receivables survive the phase/day/year boundary because they live on `FarmState` and nothing clears them at day 365. The one required persistence path that does not exist is the skipped-harvest marker: `UNHARVESTED_HISTORY_MARKERS` is documented as a planting row with no yield, but no production writer ever creates such a row, so a skipped dry-bean harvest leaves no inherited rotation pressure once the stand is terminated or replanted.

| Field | Evidence |
|---|---|
| Public tool/action and schema | `end_phase`/`end_day`, `plant_field`, `harvest_field`, `manage_storage`, `sell_spot`/`sell_direct`. |
| Registration/availability predicate | `availableToolsForState`; phase clock in `src/farmbench/runner/dispatcher.ts#invokeToolCore`. |
| Handler | Clock tools (`src/farmbench/tools/registry/clock.ts#clockToolEntries`) and the crop/sale handlers. |
| Engine mutation | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/crop-completion.ts#advanceFieldCrop`; `src/farmbench/engine/field-history.ts#withFieldHistory`. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/carry-over.ts#carryOverFieldMarkers`; `src/farmbench/engine/market-system.ts#createMarketSystem`. |
| Persisted state | `field.cropStand`, `field.fieldHistory`, lot fields, `dryingBatches`, `elevator.settlements`, `scheduled`, `ledger`. |
| Observation/alert | `field:unharvested:<field>:<crop>` alert (`src/farmbench/engine/observe-alerts.ts`), rotation pressure readout. |
| Recovery action | Terminate/replant a failed stand; harvest a standing mature stand; sell/dry a wet lot. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | Terminal NAV reads the same persisted lots; no year-boundary reset in `src/farmbench/engine/scoring.ts#computeNav`. |
| Evidence class | source-verified. |

## Boundary persistence

| State | Survives next phase? | Next day? | Year 365/1 rollover? | Proof |
|---|---|---|---|---|
| `field.cropStand` (annual) | yes | yes | yes | `advanceFieldCrop` clears only expired perennials at day 365 Night (`src/farmbench/engine/crop-completion.ts`). |
| Failed stand | yes | yes | yes | Stage/`deathCause` persist until terminated or replanted. |
| `field.fieldHistory` | yes | yes | yes | Bounded to the most recent four seasons (`src/farmbench/engine/field-history.ts`). |
| Unharvested marker | **no writer** | **no** | **no** | `#hasUnharvestedHistoryMarker` needs `yieldPerAcre === undefined`; every writer passes a number (harvest `#withHarvestHistoryOncePerCropYear`, cover termination, flower final cut). |
| Rotation pathogen pressure | recomputed from history each tick | yes | yes | `#rotationPathogenPressure` is a pure read of the persisted history. |
| Hot-bin state (`wetHoldingHours`, `wetHoldingLimitHours`) | yes | yes | yes | `advanceWetHoldingClocks` only adds hours; no reset. |
| Sample-grade lot (`grade: 'sample'`) | yes | yes | yes | Grade lives on the lot; no rollover rewrite. |
| Heat damage (`heatDamageShare`, `heatDamageApplied`) | yes | yes | yes | Stamped on the lot; `clampDryBeanHeatRecovery` keeps at least the residual. |
| Co-stored risk indexes | refreshed Night | yes | yes | `#applyCoStoredRiskIndexesNight`. |
| Drying batches | yes | yes | yes | `dryingBatches` is an additive persisted queue validated by `#assertDryingBatchState`. |
| Elevator settlements / receivables | yes | yes | yes | `elevator.settlements` rows persist; `scheduled` items carry `dueYearIndex`. |

## Notes

- A terminated or replanted stand leaves the field history untouched for non-cover crops (`src/farmbench/engine/crop-operations.ts` termination path writes history only for `cover_mix`). A dry-bean season that never completes a harvest therefore vanishes from rotation memory after termination.
- The year-boundary behavior is source-derived; no 730-day run was executed (no runtime probe authorized).
