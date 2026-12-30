# Gate 7 — Recoverable at real cost

**Verdict: Partial.** Repair, re-bale destination selection, testing, selling, supplemental feed purchase and replacement purchase are life-cycled and charged once. Re-cut/re-rake/re-bale, storage move and custom hire replacement do not exist as live recovery paths.

## Recovery comparison

| Recovery | Public path | Cost / charge | Bounded? | Once? | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Re-mow a cut field | No re-cut/re-rake operation exists; a second `mow_forage` is blocked by `ALREADY_CONTAINED` while a non-baled windrow exists | n/a | no new windrow | `forageCutBlockReason` | `engine/forage.ts#forageCutBlockReason` | **not available** — only `rake_forage` (+2 quality) before baling |
| Re-bale after a blocked bale | re-schedule `bale_forage` with a new `storageId` | storage cost `costCentsPerKg` | capacity gate | blocked notice requeues the order (`requeueBlockedWorkOrder`), `reverseWorkOrderCosts` | `engine/forage.ts#baleForage`, `engine/scheduler/index.ts` | source-verified |
| Dry/move to a better storage | no tool path | — | — | — | — | **missing** (F13) |
| Test | `manage_forage {action:'test', lotId}` | `FORAGE_TEST_COST_CENTS = 4500`, 3-day turnaround | pending cap `MAX_FORAGE_TESTS` | test sequence + `resultDay` | `engine/forage.ts#testForageLot` | source-verified |
| Sell the lot | `sell_forage {product, quantity, lotId}` | cash + `crop_sales` | capacity/refusal gate | depletes inventory; syncs forage lot | `tools/registry/markets.ts#sell_forage`, `engine/markets.ts#sellSpotLot` | source-verified |
| Feed the lot | `topUpWinterReserve` (Night) / herd feed | inventory book value transferred to reserve | integer kg | per Night | `engine/livestock-nutrition.ts#topUpWinterReserve` | source-verified |
| Emergency feed purchase | Night budget closure | `NOMINAL_FEED_VALUE_CENTS_PER_KG` × kg, cash debit, inventory debit | cash-checked (`_UNFUNDED` notice) | `FORAGE-EMERGENCY-FEED-<year>` key | `engine/forage.ts#applyForageBudgetClosure` | source-verified |
| Repair | `repair_machine {machineId}` | `repairQuoteCents` + `repairPartsDelayDays` + `repairDowntimeDays`; `partsStatus` | condition gain 20; `readyTick` | `workshopJobId`; once per breakdown | `engine/machinery.ts#repairMachine`, `#repairQuoteCents` | source-verified |
| Replacement purchase | `buy_machine` (used immediate; new 0/7 d lead) | purchase + dealer quote; tier gate | lead/queue | idempotent order key | `tools/registry/machinery.ts#buy_machine` | source-verified |
| Custom hire replacement | **no caller** for `quoteCustomHireReplacement` / `customHireWindowAvailable` / `customHireWindowCostCents`; `hire_contractor` `baling` is recorded-only | quoted `8,500¢/day + 900¢/ac` are unreachable | — | — | `engine/shop.ts#quoteCustomHireReplacement`, `engine/scheduler/work-orders.ts#customHireWindowAvailable` | **dead** (F7) |
| Lay-up / winterize | `lay_up_machine` | `MACHINE_LAY_UP_COST_CENTS = 8,500` | one shed; requires free floor | `layUpRequested` cleared; `layUpYearIndex` | `engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Clean implement | `clean_implement` | worker hours | till/plant only | hygiene record | `tools/registry/machinery-logistics.ts` | **not applicable to forage implements** (F9) |

## Change outcome without minting
- Baling refusal never mints a phantom lot; the refused `baleForage` returns `ok:false` and the scheduler requeues the order and reverses work-order costs (`reverseWorkOrderCosts`).
- Testing revalues the lot by `rfv/100` (clamped 0.6–1.2) exactly once per result, normalizing by the prior factor so repeated tests cannot compound (F: `advanceForageNight`).
- Combustion/spoilage losses reduce inventory and post `losses`/`inventory` once per Night; they never mint.
- Emergency feed is the only mint, and it is a paid cash purchase once per crop year.

## Gaps
- F13: no storage-move tool. A bale's `storageId` can only be chosen at bale time; once baled it is fixed.
- F7: custom hire cannot preserve the cut window after breakdown; replacement is the only option.
- F9: no cleaning seam between crops for mower/baler/mulcher.
- F1/F3/F4: paying for implement calibration does not change the baler/mower/mulcher outcome (baler over-charges always; mower/mulcher do nothing).
