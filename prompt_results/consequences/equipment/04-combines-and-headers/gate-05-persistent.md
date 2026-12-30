# Gate 5 — Persistent

**Verdict: Functional (source-verified).** No code path resets combine/header wear,
settings, repair debt, lot grade/contamination, wet holding, spoilage or calibration
across ticks, phases or the year boundary.

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | All mutation tools in gate 1 plus `advance_one_day`/`end_day` to cross phases and years. |
| Handler | No reset handler exists; the only year-scoped machine stamps are `layUpYearIndex`/`layUpThroughYearIndex` (intentional re-arm in the next season), `calibrationDays` (survives as absolute ordinals) and `lastFireEventId`. |
| Engine mutation | `FarmState` persists `machinery.machines`, `inventory`, `fields`, `ledger`, `workOrders`, `notices`, `harvestLog`, `harvestSummaries`. `dayOrdinal` comparisons for calibration/lease/odometer span years. `state` is hashed canonically for snapshots (`persistence/snapshot-storage.ts`). |
| Scheduler / Night caller | `createSchedulerSystem` uses `autoResumeDecision` (`AUTO_CANCEL_PAUSED_DAYS = 21`) across years; `createMachinerySystem` runs per tick and Night; `applyMachineLayUp`/`applyMachineColdExposure` are per-year Night passes that gate exposure, not clear debt. |
| Persisted state | `condition`, `engineHours`, `lastServiceEngineHours`, `calibrationDays`, `combineSettings`, `rockTrap`, `spill`, `outOfService`, `readyTick`, `laidUp`, `layUpYearIndex`, `grainTankBu`, lot `moisturePct`/`grade`/`valueCents`/`combineLossApplied`/`storageStructureId`/`wetHoldingHours`/`grainTemperatureC`/`coCustoredMateRiskIndexes`, `ledger.postings`, `programsState` pavements. |
| Observation / alert | `get_machinery_status` reads persisted machine state; observation alerts are rebuilt from persisted state every round (not cached counters). |
| Recovery action | `repair_machine`, `calibrate_equipment`, `unlay_machine`, `draw_machine_from_layup`, `manage_storage` (`dry_batch`, `aerate`), `sell_spot`, `stone_pick`, `configure_machine`. |
| Buyer / disposal gate | `settledLotPriceCents` / `effectiveGradeForLot` read persisted lot quality; `sell_machine` reads persisted condition/resale; `lienSaleGuard` reads persisted pledges. |
| Ledger / NAV settlement | Ledger postings persist as `POST-` sequence; `computeNav` reads persisted `resaleValueCents` and lot `valueCents`; `forcedLiquidationNav` applies the static 0.75 machinery haircut. |
| Exact source symbol(s) | `src/farmbench/engine/state/types.ts#FarmState`; `src/farmbench/engine/state/land-state.ts#MachineState`; `src/farmbench/engine/state/storage-state.ts`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`; `src/farmbench/engine/persistence/snapshot-storage.ts` (canonical hash read path). |
| Evidence class | `source-verified`; persistence hashing `committed-artifact` from `lat.md/persistence.md`. |

## Notes

- There is no machinery `yearIndex` reset of `combineSettings`, `calibrationDays`,
  `condition`, `engineHours`, `lastServiceEngineHours`, `rockTrap` or
  `ledger.postings`. The only automatic clear is `repossessExpiredLeases`
  (intentional lease return) and `completeReadyRepairs` clearing downtime once ready.
- Lot generation/inventory carry `combineLossApplied` and deterministic ids across
  save/load (`L-<orderId>`, `L-<orderId>-STRAW`, `L-<orderId>-REMAINDER`), so a
  replay cannot re-apply the loss.
