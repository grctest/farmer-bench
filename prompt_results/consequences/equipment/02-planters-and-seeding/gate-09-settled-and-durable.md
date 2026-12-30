# Gate 9 — Settled and durable

Requirement: seed, fuel, repair, labor, crop inventory, receivables, liabilities and NAV post once and survive snapshots/replay/year rollover.

## Trace tuple

| Settlement | Posting | Replay / duplicate guard | Evidence |
|---|---|---|---|
| Seed at planting | `postPlantingSeedExpense`: `seed` debit / `inventory` credit (or `seed` debit / `cash` credit on provisional path) with value taken from consumed lots; `seedInventoryConsumed` computed once | `seedSettlementRequired` + `markPlantingSeedSettled` flag; inventory lots decremented before posting | source-verified |
| Planter fuel | tank-loaded fuel expensed at refuel; Night tank draw consumes litres (`fuelBurnAgainstReserve`, 5 L floor); `postWorkOrderCosts` skips fuel posting when `fuelTankL` defined | tank draw is derived from `lastProgressHours`; no separate fuel re-bill on tank machines | source-verified |
| Planter wear | Night `applyMachineWear` updates condition/engineHours; `lastServiceEngineHours` at service | wear drawn once per progressed tick | source-verified |
| Repair | `repair_machine` posts `repairs` debit, `cash` credit, optional `inventory` credit with `repairLedgerOnceKey`; shop `openRepairJob` posts quote and `completeRepairJob` heals with 0 cost | `hasLedgerOnceKey` pre-check → `ALREADY_SETTLED`; `ALREADY_CONTAINED` for shop completion | source-verified |
| Routine service | `runScheduledMaintenance` posts `repairs`/`cash` with cost floored at NAV gain | `maintenanceScheduled` cleared; single Night pass | source-verified |
| Cleaning | `clean_implement` posts `repairs`/`cash` 2500c | stamp overwrite; no double-post on repeat because fouling is 0 | source-verified |
| Calibration | worker hours/pay posted once; no cash ledger entry | dayOrdinal stamp | source-verified |
| Fire cleanup | `settleMachineFireCleanup` posts `losses`/`cash` with `machineFireCleanupOnceKey(fireEventId)` | `hasLedgerOnceKey` short-circuits; `PRECONDITION_FAILED` if `lastFireEventId` mismatch | source-verified |
| Spill | `settleMachineSpills` posts containment + cleanup `losses`/`cash` with per-onset once keys | posting presence guard; `cleanMachineSpill` stamp | source-verified |
| Crop inventory / NAV | harvest lot creation uses cropStand/yield; `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` | snapshot canonical hash + `assertStateInvariants`; scenarios persist full state | source-verified |
| Receivables / liabilities | `sell_machine` posts sale; lease finance tracked in finance/programs; no planter-specific receivable | ledger accounts | source-verified |

## Replay and year-boundary assertions (source-derived)

- Duplicate `repair_machine` with same key returns `ALREADY_SETTLED` before any write (no double condition gain, no double cash).
- Duplicate `completeRepairJob` returns `ALREADY_CONTAINED`; a pre-guard second open job keeps `outOfService=true` until the last job completes.
- Duplicate fire cleanup is keyed by `fireEventId`; replay returns `ok:true` without a second posting.
- `lay_up_machine` is `ALREADY_LAID_UP` on repeat within the year; `layUpThroughYearIndex` survives into spring.
- At 730 days: `field.compaction`, `calibrationDays`, `engineHours`, `cropStand`, `fieldHistory` have no reset path; `deepCompactionCarryover` is alert-only.

## Per asset

All three planters share the same settlement seams. Purchased instances have generated `machineId`s that flow into every once-key and ledger memo, so replay guards cover them identically.

## Gate result

**Fully functional.** Postings are integer cents, once-keyed, and survive snapshot/replay/year rollover. The unimplemented contamination chain has no settlement to verify (see gate 8).
