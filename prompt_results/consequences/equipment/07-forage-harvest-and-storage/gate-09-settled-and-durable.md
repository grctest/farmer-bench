# Gate 9 — Settled and durable

**Verdict: Pass (with one duplicate-hook defect noted).** Lot creation/removal, testing, fuel, repair, feed and emergency purchases post integer-cent ledger entries once; NAV recomputes from persisting state and survives replay/rollover.

## Settlement table

| Event | Public action | Ledger entries | Account(s) | Once-guard | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Bale storage charge | `bale_forage` completion -> `pay` | `storage` debit, `cash` credit | `costCents = round(quantityKg × storage.costCentsPerKg)` | order completion emits once; blocked order reverses via `reverseWorkOrderCosts` | `engine/forage.ts#baleForage` (`pay`), `engine/scheduler/index.ts` | source-verified |
| Spoil loss | Night `advanceForageNight` | `losses` debit, `inventory` credit | `round(lossKg × var)` | per Night (deterministic `uniform` key) | `engine/forage.ts#advanceForageNight` | source-verified |
| Combustion loss | Night | `losses` debit, `inventory` credit | `round(burnedKg × var)` | per Night, per lot; consumed kg prevents double count | `engine/forage.ts#advanceForageNight` | source-verified |
| Test | `manage_forage test` | `crop_protection` debit, `cash` credit 4500 | `FORAGE_TEST_COST_CENTS` | one test record per call (pending cap) | `engine/forage.ts#testForageLot` | source-verified |
| Forage sale | `sell_forage` | `cash` debit gross, `crop_sales` credit gross (plus optional `storage` drying) | revenue = gross − drying; inventory reduced via `consumeInventoryQuantity` | `sellSpotLot`; negative cash guarded | `tools/registry/markets.ts#sell_forage`, `engine/markets.ts#sellSpotLot` | source-verified |
| Emergency feed | Night budget closure | `inventory` debit, `cash` credit | `emergencyFeedKg × NOMINAL_FEED_VALUE_CENTS_PER_KG` | `FORAGE-EMERGENCY-FEED-<year>` notice id; cash check before posting | `engine/forage.ts#applyForageBudgetClosure` | source-verified |
| Fuel refill | `refuel` / input order | fuel expense debit, cash credit; tank increase | integer L at diesel quote | input order id | `engine/machinery.ts#dieselQuoteCentsPerL`, `tools/registry/machinery.ts` | source-verified |
| Repair | `repair_machine` | repairs debit (or cash), parts etc; downtime | `repairQuoteCents` | `workshopJobId`, `readyTick` | `engine/machinery.ts#repairMachine` | source-verified |
| Resale/auction | `sell_machine`, `list_machine_auction` + `settle_machine_auction` | cash debit, machinery credit (book) | `auctionRealisedGrossCents` | lot/auction id | `engine/machinery.ts#auctionRealisedGrossCents` | source-verified |
| Lay-up | `lay_up_machine`/automatic | `repairs` debit, `cash` credit 8500 | `MACHINE_LAY_UP_COST_CENTS` | `layUpRequested` cleared, `layUpYearIndex` set; skipped if already protected | `engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Spill cleanup | Night `settleMachineSpills` | cleanup debit, cash credit; spread share | `machineSpillCleanupQuoteCents` | active spill cleared; one-time | `engine/machinery-system.ts#settleMachineSpills` | source-verified |
| Unsafe forage disposal | Night | waste duty debit, cash credit | `UNSAFE_FORAGE_DISPOSAL_DUTY` | `unsafe_forage_disposal:<lot>:<year>` stamp in `programsState.applications` | `engine/waste-system.ts#chargeUnsafeForageDisposalOnce` | source-verified |

## NAV / invariants
- `computeNav` includes cash, inventory valuation, machinery resale-at-condition, receivables and liabilities; `forcedLiquidationNav` and `scoreFarmRun` share the same persisted fields.
- `assertForageState` verifies: collection caps; unique field/lot/test ids; windrow validity; lot validity; one-to-one lot-to-inventory mapping; storage per-kind capacity; test validity. Violations throw `TypeError` in the invariant pass.
- Ledger account balances are recomputed from the posted entries (`accountBalanceCents`), so a replay of a tool/Night produces either an idempotent hit (notice/once key) or an identical state.

## Duplicate-hook / replay findings
- **F2**: `applyCalibrationConsequences` has an extra Night baler branch that would double-apply the 6% quality loss if its lot lookup were correct. It checks `inventoryLotId === 'L-${order.id}'` which never matches `L-FORAGE-...` (nor `L-${order.id}-STRAW`), so it is inert. The good side is no double charge today; the defect is that fixing the lookup without removing the completion-side factor would double-count.
- Completion-side wear/fuel/breakdown is intentionally deferred to the machinery tick (`scheduler/index.ts` comment) so the same tick is not charged twice.
- Blocked bale requeue reverses work-order costs (`reverseWorkOrderCosts`) so a failed bale mints no cost.

## Durability
- No year rollover resets `ledger`, `finance`, `inventory`, `machinery` or `forage`; `advancePhase` only rolls the clock.
- `finance.cashCents` is kept consistent with ledger `accountBalanceCents` after each posting (`sellSpotLot`, `applyForageBudgetClosure`).
