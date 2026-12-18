# Stage 7 — Repair and parts

**Stage verdict: Fully functional**
Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 7.1 | `repair_machine` quotes through `repairQuoteCents` / `repairNetNavCents` | `machinery-repair.ts#309-330` (`machineRepairQuote`), `#479-483` (`repairNetNavCents`); `machinery.ts#1042-1054, #1094-1102, #1129-1165` | Pass | source-verified |
| 7.2 | Downtime 2 or 4 days + parts delay 0 in stock / 5 peak / 2 otherwise, −1 express, −1 yard, floor 1 | `machinery.ts#repairDowntimeDays#1011-1039`, `#repairPartsDelayDays#997-1003`, `#REPAIR_EXPRESS_MULTIPLIER=1.5#994` | Pass | source-verified |
| 7.3 | Express costs 1.5× | `machinery.ts#repairQuoteCents#1042-1054` (`base × 1.5`) | Pass | source-verified |
| 7.4 | Yard repair: half cash quote, spare-parts lot, worker skill ≥0.5, 4 crew-hours | `machinery.ts#machineRepairQuote#1158-1161` (labour half, parts leg); `machinery-repair.ts#179-187, #225-229, #248-267` (skill gate, parts gate), `#REPAIR_YARD_LABOUR_HOURS#39`, `#491` | Pass | source-verified |
| 7.5 | NAV debits true cost once | `machinery-repair.ts#postOnceKeyedLedgerEntry`/once-key `#431-448` (`ALREADY_SETTLED`), `assertStateInvariants#463`, `repairNetNavCents#479` | Pass | source-verified |

## Complete trace

- **Public tool / action + schema.** `repair_machine` (`machinery`, `repair`, `M/A/E`, declared TypeBox schema with `vendor: dealer|yard#76-78`, `express#86`, `workerId#83`, `machineId`); `manage_shop` (`shop` domain) sequences jobs via `shop.ts#openRepairJob/#completeRepairJob`; `get_machinery_status` (`machinery`, `status`, `*`).
- **Registration and availability.** `repairToolEntries` includes `repair_machine` once (`machinery-repair.ts#53-497`); `repair_structure` and `recalibrate_sensor` are distinct names; yard path additionally requires an employed skilled worker and an on-hand `spare-parts` lot.
- **Handler.** `repair_machine#97-495`: machine lookup, full-condition vs current condition check (`MACHINE_AT_FULL_CONDITION#121`), duplicate pending repair guard (`#134`), vendor validation (`#139-146`), worker skill/fatigue gate (`#167-248`), parts gate (`#248-267`), quote via `machineRepairQuote#309-330`, cash gate (`#345`), ledger post with once-key (`#430-448`), invariants (`#463`).
- **Engine mutation.** `repairMachine` (`machinery.ts#465-475`) restores condition via `withRecomputedResale` and returns rounded cost; `machine.outOfService`/`readyTick` cleared on completion; paused work orders resumed from persisted `repairResumeWorkOrderIds`.
- **Scheduler / Night caller.** On breakdown, `machinery-system.ts#488-505` builds the same `machineRepairQuote` to set downtime; the machinery completion pass reads `readyTick` and restores service; `shop.ts#completeRepairJob` reuses `repairMachine` for sequenced jobs.
- **Persisted state and invariants.** `machine.condition`, `resaleValueCents`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`, `state.inventory` spare-parts quantity, labour hours/pay; `assertStateInvariants` on the repair result and dispatcher post-invoke.
- **Observation / alert.** `get_machinery_status#720-726` publishes `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`; rejection codes `PARTS_UNAVAILABLE` (with `enablingTool: order_parts`/`get_inventory`), `INSUFFICIENT_SKILL`, `ALREADY_SETTLED`, `REPAIR_ALREADY_PENDING` are specific and non-destructive.
- **Ledger / NAV settlement.** `partsCents` credited from inventory, `labourCents` + `partsCents` debited to repairs, cash credited (`machinery-repair.ts#430-441`), posted once via `postOnceKeyedLedgerEntry`; `netNavCents = repairValueGain − cost` disclosed once (`#479-483`); `fullConditionValueCents` basis prevents compounding NAV (`machinery.ts#491-503`).
- **Exact source symbols.** `engine/machinery.ts#994-1003, #1011-1039, #1042-1054, #1062-1072, #1094-1102, #1129-1165, #465-475`; `tools/registry/machinery-repair.ts#39, #53-497`; `engine/shop.ts#openRepairJob, #completeRepairJob`; `engine/ledger.ts#270-290`; `engine/state/invariants.ts#1568-1577`.
- **Evidence class.** source-verified.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✓ · Repeatable ✓ (source-level). The yard/dealer and express/parts economics are caller-proof and post once.

Back to the [pack index](README.md).
