# Gate 5 - Persistent

**Verdict: PARTIAL**

**Evidence class: source-verified** for the writers and readers; the day-365 behaviour is derived from `advancePhase`.

Residual grade, hold, residue debit, wear/replacement history and liability markers survive the documented boundaries (next tick, phase, crop-year rollover, snapshot/replay), with three named exceptions.

## Trace tuple

| Residual state | Writer | Persisted carrier | Survives day 365? | Reader in the new year | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Treatment withdrawal | `recordTreatment` | `herd.treatments[].startedTick + withdrawalTicks` (absolute ticks) | Yes - absolute ticks, no year reset | `checkLivestockSaleAllowed` | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | source-verified |
| Clinical hold | `advanceHerdForTick` | `herd.clinicalSick` | Yes until a recovery clears it (M-02 makes it sticky) | `isClinicallySick` | `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` | source-verified |
| Lot hold | honey withdrawal / lot stamps | `lot.lotHoldUntilTick` absolute ticks | Yes | `lotHoldActive` | `src/farmbench/engine/food-safety.ts#lotHoldActive` | source-verified |
| Residue result | sale outlet / paid lab | `inventory[].residueTestResult` | Yes (immutable; no re-test) | `lotConsumptionBlock`; `environmentalQualityBreakdown` | `src/farmbench/engine/food-safety.ts#withPersistedResidueResults` | source-verified |
| Egg contamination | collection | `storageQuality.eggContaminationPct` | Yes | `eggLotContaminationShare` | `src/farmbench/engine/food-safety.ts#eggLotContaminationShare` | source-verified |
| Heat damage | drying | `heatDamageShare`, `heatDamageApplied` | Yes | `grainGradeAfterDrying`; grade ladder | `src/farmbench/engine/drying.ts#dryGrainLot` | source-verified |
| Wet-holding history | wet clock | `wetHoldingHours`/`wetHoldingLimitHours` | **Deleted by drying** | none | `src/farmbench/engine/drying.ts#clearWetClockIfDry` (L-03) | source-verified |
| Machine wear/hours | Night wear / repairs | `condition`, `engineHours`, `odometerKm`, `fullConditionValueCents` | Yes | `realisticResaleValueCents`; NAV | `src/farmbench/engine/machinery.ts#withRecomputedResale` | source-verified |
| Repair history | repair/shop | ledger `repair:<machine>:<job>` once keys | Yes (ledger retained) | `isRepairSettled` | `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`, `#isRepairSettled` | source-verified |
| Perennial yield history | `recordBlockYield` | `block.yieldHistory` (four bounded observations) | Yes | `perennialBlockFactor` | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | source-verified |
| Perennial removal | `removeBlock` | `fieldHistory` row + `lastPerennialRemovalYearIndex` | Yes | `orchardReplantSuccessorPressure` | `src/farmbench/engine/perennial-blocks.ts#orchardReplantSuccessorPressure` | source-verified |
| Apple/orchard disease | `recordBlockDiseasePressure` | block disease pressure on the stand | Yes | `perennialBlockFactor` | `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` | source-verified |
| Liability markers | waste/Night | `extendedSystems.waste`, `programsState.funds`, ledger once keys | Yes | Night inspection, `hasLedgerOnceKey` | `src/farmbench/engine/waste-system.ts#chargeWasteDuty` | source-verified |
| Snapshot durability | `commitPhase` | SQLite `state_snapshot` with `state_hash` | Yes | `parseSnapshotRow` re-hashes and runs invariants | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` | source-verified |

## Year-boundary proof

`src/farmbench/engine/clock.ts#advancePhase` rolls `day 365` to `yearIndex + 1, day 1` and returns only a clock object - it touches no farm state. There is no year-boundary clearing pass for treatments, holds, grade, residue results, wear, block history or funds markers. Each reader above keys on absolute ticks, a persisted yearIndex stamp, or a once key, so it reads the same residual state in the new year.

## Gaps

- **H-01 (High):** a failed residue result is persisted but not recoverable; persistence without a lawful exit strands the lot.
- **L-02 (Low):** `herd.treatments` is never pruned and is not bounded by any invariant; residual history is durable but unbounded.
- **L-03 (Low):** drying deletes the wet-holding clock and its history instead of retaining a bounded stamp.
