# Stage 9 — Repair and parts

**Stage verdict: Fully functional** (quotes, downtime bands, full/express/yard paths and condition restoration are live and single-writer).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `repairQuoteCents` and `repairDowntimeDays` price parts/downtime through published bands | source-verified | `machinery.ts#repairQuoteCents`, `#repairPartsDelayDays` (997: 0/5/2), `#repairDowntimeDays` (1011), `#REPAIR_EXPRESS_MULTIPLIER = 1.5`, `#isPeakRepairSeason` (1005) |
| `repairToolEntries` exposes full/express/yard paths with exact schemas | source-verified | `tools/registry/machinery-repair.ts#repairToolEntries` (`repair_machine` at 57): `vendor` dealer|yard, `express` boolean, `workerId`, closed schema |
| Rejected quote consumes nothing | source-verified | repair handler validates vendor (139), yard skill/parts (147–259) and ledger balance before posting; insufficient cash/parts return codes without state writes |
| Restored condition/hours match the quote on return | source-verified | `repairMachine` + `withRecomputedResale`; handler reports `publishedQuoteBasis: full_condition` and charged `repairQuote` (partsCents + labourCents = repairs debit) at 335–491 |
| Work orders paused by breakdown resume after repair | source-verified | `machineRepairQuote.resumeWorkOrderIds` persisted as `repairResumeWorkOrderIds`; `machinery-system.ts#createMachinerySystem` resumes exactly that record via `pausedWorkOrderIdsForMachine` |

## Complete trace

- **Public tool/action and exact schema.** `repair_machine` with `machineId`, `vendor: 'dealer'|'yard'`, `express?: boolean`, `workerId?`; `manage_shop` (`order_parts`, `open_repair_job`, `complete_repair_job`) exposes the parts/bay sequence; `get_machinery_status` and `shop` status publish quotes.
- **Registration and availability predicate.** `repair_machine` is provider-admitted phase M/A/E; `manage_shop` is a separate group; no catalog prerequisite that hides it after purchase.
- **Handler → engine mutation.** The handler resolves the machine, validates vendor/express/yard worker, checks spare-parts on hand for yard work, computes `repairQuoteCents(fullConditionValueCents, conditionGain, express, peakSeason)` and `repairDowntimeDays`, debits `repairs` for parts+labour (yard labour recorded as worker hours), credits cash/inventory appropriately, calls `repairMachine` to raise condition and recompute resale, sets `outOfService`/`readyTick`, and stamps resume ids.
- **Scheduler/Night caller.** Night machinery completion pass clears `outOfService` when `readyTick` passes and resumes exactly the orders the job paused; if an order cannot resume it falls back to scheduler machine-breakdown recovery with an enabling tool. `shop.ts#completeRepairJob` calls the same `repairMachine` and resets service clocks for service jobs.
- **Persisted state and invariants.** `machine.condition/resaleValueCents/outOfService/readyTick/repairResumeWorkOrderIds`, ledger postings, worker hours; `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` reports condition/resale and the published full-basis quote; refusals name `buy_ppe`/`hire_worker`/`order_parts`/`manage_shop` where relevant.
- **Ledger/NAV settlement.** `partsCents + labourCents` exactly equals the `repairs` debit; resale recomputed from the stable full-condition basis so repair cannot compound NAV from a low-condition value.
- **Exact source symbols.** `engine/machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairMachine`, `#machineRepairQuote`, `#pausedWorkOrderIdsForMachine`, `#fullConditionValueCents`; `tools/registry/machinery-repair.ts#repairToolEntries`; `engine/shop.ts#openRepairJob`, `#completeRepairJob`, `#SHOP_PARTS`; `engine/machinery-system.ts#createMachinerySystem`.

Back to the [pack index](README.md).
