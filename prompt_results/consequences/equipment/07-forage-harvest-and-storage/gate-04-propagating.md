# Gate 4 - Propagating

**Gate question:** do real paths reach the tractor, other implements, fields/zones, forage lots, storage bins, herd rations, workers, contractors and shared machine/crew capacity, and do chain reactions compound?

**Verdict: Partially supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days (730 multi-season). Runtime not re-probed.

## Consequence record

| Spread | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tractor + implement both wear | Any active order | Both bound | Machinery tick | Same hours applied to power unit and working implement; either break pauses the order | `createMachinerySystem` | Both machine records | Pause reason `machine breakdown` | Repair either | None | Fuel/wear, resale | `machinery-system.ts:340-529, 553-570` | source-verified |
| Shared capacity loss | Any order | Broken/grounded/laid-up machine excluded | `capacityResourcesForState` | Machine slots drop from the serviceable fleet; crew from payroll | Scheduler dispatch | Capacity snapshot | `get_action_capacity` | Repair, hire, buy, lay-up draw | None | Repair/hire costs | `scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Missed cut window | `manage_forage mow` | Field has a stand; one cut/year | `forageCutBlockReason` | `lastForageCutYearIndex` blocks a second cut; a pending windrow blocks normal harvest | Scheduler completion | Field and windrow stamps | Cut window advisory | Next crop year | None | Delayed stand value | `forage.ts#forageCutBlockReason`; `registry-work-orders.ts:914-946` | source-verified |
| Failed cover termination | `terminate_crop` omitted or order broken | Stand remains | None | Cover stand persists; no N credit, no weed-seedbank factor, no residue return | n/a | Field cropStand/seedbank | Field status | Re-terminate | None | No credit | `crop-operations.ts#applyCoverTermination` | source-verified |
| Forage lot -> herd ration | Night herd tick | Ruminant herd, winter season, stored ration > 0 | `topUpWinterReserve` -> `consumeStoredForage` | Hay/silage kg and value drawn into reserve; feed expense at consumption | Livestock Night pass | Herd reserve, inventory | Budget closure/ration notices | Buy feed, bale more | No refusal (F-07-01) | Inventory -> feed expense | `livestock-tick.ts:1374`; `livestock-nutrition.ts:1046-1079` | source-verified |
| Feed shortfall -> emergency purchase | `manage_forage budget` | Budget set, livestock winter demand > stock | `forageBudgetClosure` -> `applyForageBudgetClosure` | Buys hay/silage at nominal value once per crop year, posts inventory/cash | Labor Night pass | Emergency inventory lots, notice | `FORAGE_FEED_COVER_SHORTFALL` | Sell/re-budget | None | Inventory debit/cash credit | `forage.ts:692-770, 1610-1679` | source-verified |
| Bale -> structure/workers/liability | Night | Requires structure stamp + top-level moisture | `applyStorageCombustionNight` | Would warm mates, damage structure, post liability, record incident | Infrastructure Night pass | None for forage bales | None | `cleanStorageStructure` (no caller) | n/a | None | `infrastructure-assets.ts:2865-3000` | source-verified - unreachable for forage bales (F-07-02) |
| Co-stored contagion | Night and sale | Lot in a structure | `applyCoStoredRiskIndexesNight`; `coStoredMycotoxinRisk` | Mate risk stamps; sample-grade cap | Market Night pass; sale gate | `coStoredMateRiskIndexes` | Sale grade | Move wet lot out (500c isolation) | Grade refusal | Sale price | `drying.ts:1607-1666`; `market-system.ts:755` | source-verified - excludes hay (no top-level moisture) |
| Contractor baling | `hire_contractor` | Contractor capacity | `hireContractorToolEntry` | Books crew-days and cost; no forage lot | Tool | Contractor booking | Contractor notice | Cancel (25%) | None | Contractor expense | `machinery/hire-contractor.ts:208` | source-verified (recorded-only) |
| Worker injury | Night | Heavily scheduled worker | Labor Night pass | Injury record, availability loss, comp claim | `createLaborSystem` | Worker injury, payroll | Injury notice | `rest_until_fit`, payroll | None | Comp premium/claim | `labor-system.ts:244-300` | source-verified |

## Per-asset decisions

- **Baler:** wears with the tractor, can break either half, and its lots feed the herd. Storage-fire spread to structure/workers is **not** reachable.
- **Forage cutter:** shares tractor hours and crew slots; a broken cutter delays the only cut window and blocks normal harvest for the year.
- **Roller:** shares tractor capacity and mutates field stand truth; no cross-field spread.
- **Mulcher:** shares tractor capacity; termination failure leaves multi-season cover/seedbank legacy.

## Notes

The worst-case chain requested by the prompt - missed cut -> rain damage -> wet bale heating -> feed refusal -> herd shortfall -> emergency cash outlay - is only partially realized: the first five links exist, but feed refusal does not (F-07-01), and heating is confined to the forage seam rather than spreading to structures (F-07-02).
