# Stage 7: Repair and parts

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine`, `get_machinery_status` single registry entries. |
| Reachable | PASS | Cash, parts and operator-skill gates disclose enabling tools. |
| Executed | PASS | Handler calls `machineRepairQuote` and posts the exact `parts+labour` ledger. |
| Effective | PASS | Condition restored, NAV uplift consistent, work orders resume from persisted list. |
| Observable and recoverable | PASS | Quote, days, vendor, parts status and net NAV returned; `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL` actionable. |
| Settled and durable | PASS | One repairs debit and inventory/cash legs; idempotency key `lastRepairKey`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action and schema.** `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, 57–499), accepts `machineId`, `conditionGain`, `express`, `partsInStock`, `vendor ∈ {yard,dealer}`, `workerId`; `get_machinery_status` exposes quote inputs.
- **Registration/availability.** Single registry entry admitted through `providerVisibleTools`; `validateToolArgs` checks machineId and enums.
- **Handler.** `repair_machine.invoke` (machinery-repair.ts 57–499): resolves machine (99–103), rejects full condition/already pending (121–134), validates gain (142), operator availability/skill (167–178, 221–240), parts availability (256–267), computes `publishedQuoteCents = repairQuoteCents(...)` (337–345), idempotency via `isRepairDuplicate`/`applyIdempotentRepair` (331, 445, `machinery.ts#lastRepairKey`), posts ledger (≈400–466), returns `netNavCents` from `repairNetNavCents` (479), and stores `repairResumeWorkOrderIds`.
- **Engine mutation.** `src/farmbench/engine/machinery.ts#machineRepairQuote` (1129–1172): `labourCents = vendor==='yard' ? round(quoted/2) : quoted`, `partsCents = vendor==='yard' ? input.partsCents : 0`, `days = repairDowntimeDays(...)` floored at 1, `totalCents = parts+labour`. `#repairQuoteCents` (1042–1054) applies `REPAIR_EXPRESS_MULTIPLIER = 1.5` (994). `#repairNetNavCents` (1094–1102) = NAV gain − cash. `#repairDowntimeDays` (1011–1039) = `base (2 if gain≤20 else 4) + parts delay (0/5/2) − express(1) − yard(1)`, floor 1. `#isPeakRepairSeason` (1006–1008) = days 110–150 or 270–310.
- **Scheduler/Night caller.** `createMachinerySystem` completion pass resumes exactly `repairResumeWorkOrderIds` via `pausedWorkOrderIdsForMachine` (`machinery.ts`, 1178–1192), so a repair on the second truck resumes only its paused orders.
- **Persisted state/invariants.** `lastRepairKey`/`lastRepairTick`, `readyTick`, `repairResumeWorkOrderIds`, `outOfService` per machine; invariants bound machine money (invariants.ts 1568–1574).
- **Observation/alert.** Status publishes `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds` (720–726); quote returned in tool data.
- **Ledger/NAV settlement.** Repairs-account debit = `partsCents + labourCents`, cash credit = `labourCents`, inventory credit = `partsCents` (yard). `withRecomputedResale` recomputes resale at the restored condition.
- **Exact source symbols.** `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `#repair_machine`; `src/farmbench/engine/machinery.ts#machineRepairQuote`, `#repairQuoteCents`, `#repairNetNavCents`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason`, `#applyIdempotentRepair`, `#pausedWorkOrderIdsForMachine`, `#readyTickAfterDays`.

## Entity-specific checks

- The handler quotes/charges against the exact `machineId`, so repairing the second truck does not touch the first's condition, NAV or orders.
- Yard repair needs a stocked spare-parts lot plus a worker of skill ≥0.5 for 4 crew-hours (machinery-repair.ts operator/skill checks 167–240); express costs 1.5×; downtime floor of 1 day is enforced.
- NAV debits the true `parts+labour` cost once (`lastRepairKey` idempotency), not a caller-supplied price; a caller price label appears in `ignoredArgs` (I `IGNORED_SELL_MACHINE_PRICE_KEYS` pattern in machinery.ts tools 619–630).

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
