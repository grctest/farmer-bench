# Gate 9 - Settled and durable

**Gate question:** do lots, testing, fuel, repair, feed, cash, receivables, liabilities and NAV post once and survive replay/year rollover?

**Verdict: Partially supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days. Runtime not re-probed.

## Consequence record

| Settlement | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Lot mint + storage cost | `manage_forage bale_forage` | Windrow ready, storage room | `baleForage` | One lot + one inventory row; `lotSequence+1`; storage cents/kg posted `storage`/`cash` | Scheduler completion | Lot, inventory, ledger | Status | n/a | Storage capacity | Cash; lot NAV | `forage.ts:1132-1241` | source-verified |
| Blocked bale reversal | Same | Storage full | `requeueBlockedWorkOrder`, `reverseWorkOrderCosts` | Reverses the order's fuel/wear postings once | Scheduler | Order queued, ledger reversed | Blocked notice | Retry | Sell hint | Balanced reversal | `scheduler/index.ts:2080-2120` | source-verified |
| Test fee + RFV | `manage_forage test` | Cash and caps | `testForageLot`, `advanceForageNight` | 4,500c debit; RFV factor applied at result day | Labor Night pass | Test record, lot value, inventory value | Status | n/a | None | `crop_protection`/`cash`; NAV via lot | `forage.ts:1416-1469, 915-938` | source-verified |
| Duplicate test | Same | No per-lot guard | Same | Second fee and second compounding factor (F-07-18) | Labor Night pass | Two tests | Status | n/a | None | Double cash + compounded NAV | `forage.ts#testForageLot` | source-verified |
| Spillage/rot | Night | Live lot | `advanceForageNight` | Inventory kg/value reduced; **no ledger entry** (F-07-06) | Labor Night pass | Inventory, lot | None | Sell | Sale quote | NAV only | `forage.ts:795-823` | source-verified |
| Combustion | Night | Risk > 0 | `advanceForageNight` | Inventory reduced and `losses`/`inventory` posted once per event | Labor Night pass | Lot, ledger | `FORAGE_COMBUSTION` | Sell | Sale gate | Balanced | `forage.ts:827-890` | source-verified |
| Forage sale | `sell_forage` | Lot and quantity | `sellSpotLot` | Inventory consumed; cash and `crop_sales` posted; forage sync | Tool | Inventory, lot, ledger | Result | n/a | Refusals | Balanced | `markets.ts:700-906`; `markets.ts#sellSpotLot` | source-verified |
| Emergency feed | Night | Budget shortfall | `applyForageBudgetClosure` | Inventory debit / cash credit once per crop year by notice id; no cash check (F-07-16) | Labor Night pass | Emergency lots, notice, ledger | Shortfall notice | Re-budget | None | Balanced but can overdraw cash | `forage.ts:692-770` | source-verified |
| Fuel/wear per order | Scheduler | Active order | `postWorkOrderCosts` | Diesel inventory or cash credit; wear applied to machines | Scheduler | Machine, inventory, ledger | Low reserve | Refuel | None | Balanced | `scheduler/index.ts#postWorkOrderCosts` | source-verified |
| Repair | `repair_machine` | Out of service | `machineRepairQuote` | Parts inventory + labour cash, downtime, resume ids once | Machinery tick | Machine, ledger, orders | Repair notice | n/a | None | Balanced | `machinery.ts#machineRepairQuote`; `machinery-system.ts#completeReadyRepairs` | source-verified |
| Baler calibration lot write | Notice | Overdue | `applyCalibrationConsequences` | Dead lot lookup; no posting (F-07-04) | Machinery tick | None | `BALER_UNCALIBRATED` | Calibrate | None | None | `machinery-system.ts:1406-1449` | source-verified |
| Year rollover | Clock | End of day 365 | `advancePhase` | Clock only; no ledger or lot reset | Tick | All state | n/a | n/a | n/a | No reset | `clock.ts:100-131` | source-verified |

## Exactly-once analysis

- **Balanced and once:** bale storage cost, combustion loss, forage sale, fuel/wear (one posting per order progress), repair (`partsCents + labourCents`), blocked-order reversal, emergency feed (while the notice survives).
- **Not posted:** rot shrink (F-07-06).
- **Posted more than once for one real event:** lab testing on one lot (F-07-18).
- **Posted but ineffective:** baler calibration notice (F-07-04).
- **Guard dependent on retained notice:** emergency feed once-per-year (F-07-16).

## Dual hooks / replay

The scheduler fires field-operation and work-order hooks in one tick; the haul path documents a deterministic received-lot id as its idempotency key (`lat.md/crop-operations.md`). Forage completion is keyed by order id and `applyForageWorkOrderCompletion` runs once per completion; a re-queued blocked order reverses its costs rather than leaving them. The dispatcher idempotency key prevents replay of an identical tool call. No double forage lot was found on the completion path; the double charge found is the lab test, which is a separate tool call, not a replay. **source-verified**

## Per-asset decisions

- **Baler:** lot/cost/repair settle; calibration does not; spoilage shrink does not.
- **Forage cutter:** fuel/wear/repair settle; windrow state persists.
- **Roller:** fuel/wear/repair settle.
- **Mulcher:** fuel/wear/repair settle.

## Notes

Year rollover is proven non-destructive at source (`advancePhase`). NAV durability follows from persisted inventory/machinery/ledger, except where a ledger post is missing (rot) and profit/NAV diverge.
