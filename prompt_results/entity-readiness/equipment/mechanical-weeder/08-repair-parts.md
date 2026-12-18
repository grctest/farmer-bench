# Stage 8 — Repair and parts

**Stage verdict: Fully functional.** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| Parts at 0/5 peak/2 baseline days | Pass | `repairPartsDelayDays(inStock, peakSeason)` = 0 / 5 / 2 (`engine/machinery.ts#repairPartsDelayDays` line 997); `isPeakRepairSeason` days 110–150, 270–310 (line 1006) | source-verified |
| Downtime 2 or 4 days | Pass | `repairDowntimeDays` base = `conditionGain <= 20 ? 2 : 4`, plus parts delay, minus express/yard days, floored at 1 (`#repairDowntimeDays` line 1011) | source-verified |
| Express 1.5× | Pass | `REPAIR_EXPRESS_MULTIPLIER = 1.5` (line 994); `repairQuoteCents` multiplies base (line 1042) | source-verified |
| Yard at half cash, skill ≥0.5, 4 crew-hours | Pass | `machineRepairQuote`: yard `labourCents = round(quotedCents/2)` (line 1159); `repair_machine` enforces `skill < 0.5` refusal (tools/registry/machinery-repair.ts lines 179, 225); `REPAIR_YARD_LABOUR_HOURS = 4` (line 40) | source-verified |
| Full / express / yard paths with exact schema | Pass | `repairToolEntries` entry `repair_machine` (order 46) hand-written closed schema: `machineId`, `conditionGain` (1–100, default 20), `vendor` enum dealer/yard, `workerId`, `express` (`machinery-repair.ts` lines 53–91) | source-verified |
| Rejected quote consumes nothing | Pass | `REPAIR_ALREADY_PENDING`, `MACHINE_AT_FULL_CONDITION`, `INSUFFICIENT_CASH` / `NO_OPERATOR` return unchanged `state` before any posting | source-verified |
| Restored condition/hours match quote on return | Pass | `repairMachine` applies `conditionGainApplied`; `readyTick` gates return; completion pass resumes persisted `repairResumeWorkOrderIds` (`machinery-system.ts#completeReadyRepairs`) | source-verified |
| Shop seam sequences jobs | Pass | `shop.ts#openRepairJob` / `#completeRepairJob` use the same `repairMachine` and downtime (documented in `machinery-labor.md`) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `repair_machine` as above; `repair_structure` (order 46.5) is out of scope for the weeder; `manage_shop` sequences jobs.
- **Registration/availability predicate.** `repairToolEntries` spread once into `machineryToolEntries` (`tools/registry/machinery.ts#machineryToolEntries` line 1608); no duplicate (registry throws on duplicates).
- **Handler.** `repair_machine.invoke` validates machine, condition gain, pending job, vendor, worker skill/crew, parts stock, cash; builds `machineRepairQuote` (one quote authority) then posts and stamps out-of-service/readyTick.
- **Engine mutation.** Condition restored through `repairMachine`; `resaleValueCents` recomputed; `outOfService`/`readyTick` set; paused order ids persisted as `repairResumeWorkOrderIds`.
- **Scheduler/Night caller.** `completeReadyRepairs` (machinery tick line 269) returns the machine to service at `readyTick` and resumes exactly the persisted order list (`pausedWorkOrderIdsForMachine`).
- **Persisted state & invariants.** `machine.condition`, `resaleValueCents`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`; ledger `repairs` debit = `partsCents + labourCents`. Invariants enforce safe-integer money and bound condition/readyTick.
- **Observation/alert.** `get_machine_status` publishes the full-condition published quote and the charged resale-basis quote with `publishedQuoteBasis: 'full_condition'` (`machinery-repair.ts` lines 473–490); breakdown alert names `repair_machine`.
- **Ledger/NAV settlement.** `repairs` debit and `cash`/`inventory` credits posted once with repair once keys (`ledger.ts#repairLedgerOnceKey`); `repairNetNavCents` keeps NAV honest (`machinery.ts#repairNetNavCents`).
- **Exact source symbols.** `machinery.ts#repairPartsDelayDays`, `#isPeakRepairSeason`, `#repairDowntimeDays`, `#repairQuoteCents`, `#machineRepairQuote`, `#repairMachine`, `#REPAIR_EXPRESS_MULTIPLIER`, `#pausedWorkOrderIdsForMachine`; `tools/registry/machinery-repair.ts#repairToolEntries`, `#REPAIR_YARD_LABOUR_HOURS`; `machinery-system.ts#completeReadyRepairs`.

## Findings for this stage

None. All repair economics are engine-authoritative and consume the same persisted condition basis.

Back to [index](README.md).
