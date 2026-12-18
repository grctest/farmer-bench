# Stage 7: Repair and parts

**Stage verdict: Fully functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` registered once (orders 46/46.5) with full schema |
| Reachable | PASS | phases M/A/E; vendor, worker and spare-parts prerequisites visible in schema/description |
| Executed | PASS | handler quotes through `machineRepairQuote` and posts a balanced ledger line |
| Effective | PASS | condition restored, `outOfService` cleared at `readyTick`, NAV debited true cost once |
| Observable and recoverable | PASS | quote/days/vendor/resume ids in result; `partsStatus`, `repairTimeDays` in status |
| Settled and durable | PASS | once-keyed ledger posting; repair rewires bound work orders |
| Repeatable and economical | NOT VERIFIED | no fixed-seed express/yard/parts run executed |

## Complete trace

- **Public tool/action and schema.** `repair_machine {machineId, conditionGain=20, express?, vendor:'dealer'|'yard', workerId?}`; schema in `repairToolEntries` (`Type.Object`, closed vendor union). `repairQuoteCents`, `repairNetNavCents`, `repairDowntimeDays`, `machineRepairQuote`, `repairPartsDelayDays` are exported engine authorities.
- **Registration/availability.** `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` once; assembled into the registry. `manage_shop` (`src/farmbench/tools/registry/shop.ts`) sequences `orderParts`/`openRepairJob`/`completeRepairJob` against the same `repairMachine` authority.
- **Handler.** Yard repairs require a stocked spare-parts lot and an employed worker with skill ≥0.5 for 4 crew-hours (`REPAIR_YARD_LABOUR_HOURS=4`); dealer repairs are cash-only. `machineRepairQuote` computes `labourCents` (yard = half the dealer quote), `partsCents` (yard lot value, dealer 0), `days = repairDowntimeDays({conditionGain, express, partsInStock, peakSeason, vendor})`, and `totalCents = parts + labour`. `repairQuoteCents` applies the 1.5× express premium; `repairPartsDelayDays` = 0 in stock / 5 peak / 2 otherwise; `repairDowntimeDays` base 2 (gain ≤20) or 4, minus express 1 and yard 1, floored at 1.
- **Engine mutation.** `repairMachine` restores condition via the same `withRecomputedResale` used by wear/service; `repairNetNavCents = repairValueGainCents − cost` reports the NAV effect once. `repairResumeWorkOrderIds` stores the exact paused operator-held order ids bound to the machine; the Night completion pass in `machinery-system.ts#createMachinerySystem` resumes exactly that record (`pausedWorkOrderIdsForMachine`), with scheduler breakdown recovery as fallback.
- **Scheduler/Night caller.** Shop jobs call `completeRepairJob` at Night after downtime; direct `repair_machine` clears `outOfService`/`readyTick` in the handler; `runScheduledMaintenance` reuses the same quote for routine service.
- **Persisted state/invariants.** `machine.condition`, `resaleValueCents`, `fullConditionValueCents`, `outOfService`, `readyTick`, `partsStatus`, `repairResumeWorkOrderIds`, `inventory` spare-parts, `ledger` once key. Invariants bound conditions/ids/resume lists.
- **Observation/alert.** `get_machinery_status` publishes `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`, `condition`, `outOfService`, `readyTick`, `fullConditionValueCents`, `saleQuoteCents`. Paused-work-order alerts name `repair_machine`.
- **Ledger/NAV settlement.** Repairs-account debit equals `partsCents + labourCents`, cash leg credited, guarded by `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`; a replay cannot double-post. NAV debits the true cost once through the condition/resale write.

## Entity-specific checks

- A burst pipe from a missed winterisation is a repairable persisted consequence through `repair_burst_pipe` (`registry/infrastructure.ts`, ~653–749): 65,000¢ engine-derived bill posted once, clears `burstUntilDay` and `burstCostPosted`; it is not merely a notice. (This is separate from `repair_machine` and is the enabling tool of `PIPE_BURST_ACTIVE`.)
- Express 1.5×, yard half cash quote + spare-parts lot + skill ≥0.5/4 crew-hours, downtime 2/4 + parts 0/5/2, floor 1 day — all verified in current source.
- Caller price labels (e.g. `repairQuoteCents`) are ignored by the repair tools; the engine helper owns the quote.

## Findings

- None stage-specific. See PV-03 for the winterisation/burst authority split and PV-06 for lien-drift on sale.

Back to the [pack index](README.md).
