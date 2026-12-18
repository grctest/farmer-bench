# Stage 7 — Repair and parts

**Stage verdict: Fully functional.** `repair_machine` quotes through one authority, charges once, enforces downtime (2/4 days + parts delay, express −1, yard −1, floor 1), the 1.5× express premium, a stocked spare-parts lot and skill≥0.5/4 crew-hours for yard work, and a NAV-consistent cash debit.

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Downtime | `machinery.ts#repairDowntimeDays` (#1011) = `max(1, (gain≤20?2:4) + repairPartsDelayDays − (express?1:0) − (yard?1:0))`; `#repairPartsDelayDays` (#997) = 0 in stock / 5 peak / 2 otherwise; `#isPeakRepairSeason` (#1006) days 110–150, 270–310 | Confirmed — `source-verified` |
| Quote | `machinery.ts#repairQuoteCents` (#1042) = `round(resale×gain/100)` ×1.5 when express (`REPAIR_EXPRESS_MULTIPLIER=1.5` #994); `machineRepairQuote` (#1129) is the single parts+labour record | Confirmed — `source-verified` |
| NAV floor | `machinery.ts#repairNetNavCents` (#1094) = `repairValueGainCents − costCents`; `machineMaintenanceCostCents` floored at NAV restored (stage 6) | Confirmed — `source-verified` |
| Yard gates | `registry/machinery-repair.ts#repairToolEntries` #248-287 requires a `spare-parts` lot; #179/#225 skill≥0.5; #355-368 `updateWorkerDay({hoursWorked:4})` | Confirmed — `source-verified` |
| Express / yard economics | #292-320 `machineRepairQuote` with `express`, `vendor:'yard'`; yard labour charged at half the cash quote (`labourCents`), parts consumed from inventory | Confirmed — `source-verified` |
| One-time debit | #322-334 `repairLedgerOnceKey` + `hasLedgerOnceKey` guard before any state write; NAV debits true cost once | Confirmed — `source-verified` |
| Resume binding | #303-318 `pausedWorkOrderIdsForMachine` persisted as `repairResumeWorkOrderIds`; `machinery-system.ts#completeReadyRepairs` resumes exactly that record | Confirmed — `source-verified` |

## Complete trace

- **Public tool / schema.** `repair_machine` at order 46, phase M/A/E, hand-written `inputSchema` (`machineId`, `conditionGain` 1–100 default 20, `vendor` dealer|yard, `workerId`, `express`), `additionalProperties:false`; `repairToolEntries` also owns `repair_structure` at 46.5.
- **Registration / availability.** Single registration, schema-admitted keys all honoured; no duplicate.
- **Handler → engine mutation.** `repair_machine` → gates (presence, condition, pending, vendor, worker, parts) → `machineRepairQuote` → once-key guard → parts consumption → `repairMachine` condition/resale write, `outOfService`/`readyTick`, resume list → balanced ledger posting.
- **Scheduler / Night caller.** `machinery-system.ts#completeReadyRepairs` clears `outOfService` at `readyTick` and resumes persisted orders; `runScheduledMaintenance` uses the same `repairMachine` authority for service jobs.
- **Persisted state / invariants.** `machine.condition`, `resaleValueCents`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, inventory `spare-parts` lot, ledger once-key; `state/invariants.ts` non-negative money and unique bound machine.
- **Observation / alert.** `get_machinery_status` publishes `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`; machine-breakdown alert names `repair_machine`.
- **Ledger / NAV settlement.** `parts+labour` repairs debit, cash/inventory credit once; NAV uplift from `repairValueGainCents` matches the recorded resale.
- **Exact source symbols.** `machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#repairQuoteCents`, `#repairNetNavCents`, `#machineRepairQuote`, `#REPAIR_EXPRESS_MULTIPLIER`; `registry/machinery-repair.ts#repairToolEntries`.

No open findings. Both dealer and yard paths are caller-proof and idempotent (`source-verified`).
