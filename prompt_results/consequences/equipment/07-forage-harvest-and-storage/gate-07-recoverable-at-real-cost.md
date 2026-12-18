# Gate 7 - Recoverable at real cost

**Gate question:** are re-cut, re-rake, re-bale/dry, move to better storage, test, feed supplement, repair/parts, custom hire and replacement reachable, bounded and charged once?

**Verdict: Partially supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days. Runtime not re-probed.

## Consequence record

| Recovery | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Re-rake | `manage_forage schedule operation=rake_forage` | Live windrow; acres must match cut acres | `forageToolEntries` | +2 quality | Scheduler completion | Windrow quality | Status windrows | Yes | None | Fuel/wear | `forage.ts:1340-1351` | source-verified |
| Re-bale / salvage bale | `manage_forage schedule operation=bale_forage` | `ready`, or salvage when `rainHits >= 2` or `quality <= 60` | Same | Mints lot at salvage x0.7 quantity and x0.5 price; refuses >=22% | Scheduler completion | Lot + inventory | Blocked notice if refused | Yes | `STORAGE_FULL` | Storage cost; lot value | `forage.ts#baleForage` | source-verified |
| Re-cut | `manage_forage schedule operation=mow_forage` next crop year | One cut per field per crop year | Same | New windrow | Scheduler completion | Field stamp | Cut window | Next season only | None | Fuel/wear | `forage.ts#forageCutBlockReason` | source-verified |
| Dry / move to better storage | `manage_storage dry_batch` targets grain; no forage action exists | Hay is not a dryer lot; forage storage kind is fixed at bale | n/a | None | n/a | n/a | n/a | **Not reachable for forage lots** (F-07-05) | n/a | None | `registry-work-order-forage.ts` (no move/dry action); `forage.ts:1174` | source-verified |
| Lab test | `manage_forage {action:'test', lotId}` | Live lot, held kg > 0, cash >= 4,500, pending < 24 | `testForageLot` | Test record; result after 3 days revalues lot by RFV factor | Labor Night pass | Tests, `testedRfv`, value | `pendingTests`, `labTurnaroundDays` | Yes, but repeatable per lot (F-07-18) | None | 4,500c each | `forage.ts#testForageLot` | source-verified |
| Feed supplement / emergency feed | `manage_forage budget` then Night closure | Budget set, winter demand | `applyForageBudgetClosure` | Buys deficit once per crop year, posts inventory/cash | Labor Night pass | Emergency lots | Shortfall notice | Yes | None | Inventory/cash | `forage.ts:692-770` | source-verified |
| Repair / parts | `repair_machine {machineId, ...}` | Machine owned/out of service | Repair tool | Quote, downtime, resume ids, condition gain | Machinery tick | Machine + ledger | Repair notices | Yes | None | Parts/labour ledger; NAV | `machinery.ts#machineRepairQuote`; `machinery-system.ts#completeReadyRepairs` | source-verified |
| Custom hire / replacement | Repair result quote; Night alert | Quote only | `quoteRepairReplacementCover` | None | Shop readout | None | `shop:replacement:<machine>` | **No action spends it** (F-07-10) | n/a | None | `shop.ts:592-718` | source-verified |
| Storage cleanup | None | Helper not registered | `cleanStorageStructure` | None | None | n/a | Notice text only | **Not reachable** (F-07-09) | n/a | None | `infrastructure-assets.ts:2209` | source-verified |

## Bounded and once-only

- Forage bale storage cost is charged once at bale time (`pay` with the `storage` account, `forage.ts:1185-1192`).
- Lab tests are bounded in count (24 pending) but the same lot can be tested repeatedly; each resolved test re-multiplies `valueCentsPerKg` (F-07-18).
- Repair posts through one `machineRepairQuote` (`partsCents + labourCents`) and resumes persisted order ids once.
- Emergency feed purchase is once per crop year keyed by notice id; the guard depends on notice retention (F-07-16).

## Per-asset decisions

- **Baler:** repair, salvage bale, test and supplement work; custom hire does not settle; storage move does not exist.
- **Forage cutter:** repair, re-cut next season, re-rake.
- **Roller:** repair only; a repeated roll cannot double-dip (single-use stamp).
- **Mulcher:** repair; recalibration is charged but has no effect.

## Notes

The recovery half of the prompt is the thinnest area: three named recoveries (move to better storage, storage cleanup, custom-hire replacement) have no settling path, and testing is not once-per-lot.
