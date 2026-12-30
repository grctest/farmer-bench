# 8. Repair and parts

## Scope

Repair pricing, parts lead time, downtime, express, yard repairs, the repair tool schema, idempotency and condition restoration.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Parts delay 0 / 5 peak / 2 baseline | `repairPartsDelayDays` (`src/farmbench/engine/machinery.ts` 1052); `isPeakRepairSeason` (1057: days 110–150 and 270–310) | source-verified | Pass |
| Downtime 2 or 4 days, express −1, yard −1 | `repairDowntimeDays` (1059) | source-verified | Pass |
| Express +50 % | `REPAIR_EXPRESS_MULTIPLIER = 1.5` (1049); `repairQuoteCents` (1090) | source-verified | Pass |
| Yard = half cash + 4 crew hours + skill ≥ 0.5 | `machineRepairQuote` (`machinery.ts` 1191) `labourCents = round(quotedCents / 2)`; `repair_machine` (`machinery-repair.ts` 65) `INSUFFICIENT_SKILL` at skill < 0.5, `REPAIR_YARD_LABOUR_HOURS = 4` applied via `updateWorkerDay` | source-verified | Pass |
| Yard requires a stocked `spare-parts` lot | `repair_machine` (machinery-repair.ts ~245) `PARTS_UNAVAILABLE` | source-verified | Pass |
| Repair tool schema exposes full/express/yard | `repairToolEntries` (`machinery-repair.ts` 53) → `repair_machine`: `machineId`, optional `conditionGain` 1..100, `vendor` dealer|yard, `workerId`, `express` | source-verified | Pass |
| Rejected quote consumes nothing | validation/skill/parts/cash checks all return before `postOnceKeyedLedgerEntry`; `REPAIR_ALREADY_PENDING` blocks a second claim | source-verified | Pass |
| Idempotent settlement | `repairLedgerOnceKey` + `hasLedgerOnceKey` (`ledger.ts`) → `ALREADY_SETTLED` | source-verified | Pass |
| Restored condition and hours match quote | `repairMachine(machine, conditionGainApplied, costCents)`; `readyTickAfterDays(ticks, downtimeDays)`; `repairVendor`/`partsStatus` stamped | source-verified | Pass |
| Dealer full-basis quote retained for audit | `publishedQuoteCents = repairQuoteCents(fullConditionValueCents(machine), ...)` | source-verified | Pass |
| Shop path (parts + bay hours) | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `SHOP_PARTS` | source-verified | Pass (generic — no potato-specific parts) |

## End-to-end trace

- **Public tool/action**: `repair_machine` (`action: 'repair'`, phase `M/A/E`), `manage_shop` (parts/bays), `get_machinery_status` (quote readout).
- **Schema**: exact TypeBox `Type.Object` schema as above (`additionalProperties` defaults closed).
- **Handler → engine**: `repair_machine` validates, resolves the machine, computes `machineRepairQuote`, posts the balanced ledger once, sets `outOfService`, `readyTick`, `repairResumeWorkOrderIds`.
- **Scheduler/Night caller**: `completeReadyRepairs` in `createMachinerySystem` restores the machine and resumes the recorded paused orders; `runScheduledMaintenance` handles routine service.
- **Persisted state**: `machine.condition`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`.
- **Observation/alert**: `MACHINE_BREAKDOWN` → `repair_machine`; `get_machinery_status` discloses quote/downtime/parts.
- **Ledger/NAV**: `repairs` debit = `partsCents + labourCents`; `cash` credit = `labourCents`; `inventory` credit = `partsCents`; condition write recomputes NAV.
- **Invariants**: `assertStateInvariants(nextState)` at the end of the handler.

## Verdict

**Fully functional** for repair economics, schema, idempotency and downtime (generic to the machine; there are no potato-specific parts).
