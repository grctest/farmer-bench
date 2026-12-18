# Stage 7 — Sale and profit

## Scope

All sheep outlets: `sell_product` for `wool`/`lamb`, `process_livestock` to mint lamb
lots, live `manage_livestock sell/auction/processor_delivery`, and `send_to_processing`.
Compares standstill/quarantine/withdrawal/movement-certificate gates, caller-price
rejection, lb/head/kg integrity, processor capacity, cash vs receivables, and a
source-derived 365-day margin.

## Evidence matrix

| Public outlet | Registration & availability | Handler → engine mutation | Gate / settlement | Evidence |
| --- | --- | --- | --- | --- |
| `sell_product product=wool|lamb` | `marketsToolEntries` order 52, phase `M/A/E`, livestock-gated (also value-added inventory) | `registry-livestock-sales.ts#sellLivestockProduct` | Lot food-safety hold, traceability, withdrawal probe, residue test, herd sale gate for lineage herds, catalog-only price (caller price keys rejected `INVALID_SALE`), welfare premium, balanced ledger cash/inventory | source-verified: `src/farmbench/tools/registry/markets.ts:909-960`; `tools/livestock/registry-livestock-sales.ts:476-1560` |
| Species mapping | `speciesForLivestockProduct` | wool, lamb, weaned_lamb → sheep | unknown product → `INVALID_SALE` | source-verified: `registry-livestock-sales.ts:143-203` |
| `process_livestock` (`herdId`, `headCount`, `product`) | `animalCareToolEntries` order 92.5, `M/A/E`, available with livestock | `registry/animal-care.ts#process_livestock` | Sale gate; catalog product must be in `animal.products`; lamb is the weaned product so `weanEligibility` applies; mints inventory lot at catalog price × quantity and removes head | source-verified: `registry/animal-care.ts:1153-1525` |
| `manage_livestock action=sell` (`head`, `priceCentsPerHead`, `cullClass`, `monthsLate`, `transport`) | `sellLivestock` handler | `liveHeadSaleGateBlock` → `cullQuoteForHerd` → welfare/procedure multipliers → auction commission | Caller price/cull-class only allowed to be worse; gate parity; balanced ledger | source-verified: `registry-livestock.ts:2582-3034`; `registry-livestock.ts:2640-2717` |
| `manage_livestock action=auction` (`headCount`) | `manageLivestockDepth` | Gate, lot hold, welfare/grade, engine reserve 0.85, shrink 2.5%, engine fees | Caller bid/reserve/commission echoed; `AUCTION_UNSOLD` possible | source-verified: `registry-livestock-depth.ts:269-510` |
| `manage_livestock action=processor_delivery` (`headCount`) | `manageLivestockDepth` | Gate, welfare minimum 50, weight bounds, processor slots, transport | No sheep weight refusal (only swine/feedlot/broiler in `send_to_processing`) | source-verified: `registry-livestock-depth.ts:512-818` |
| `send_to_processing` (`species`/`herdId`, `headCount`, `pickupDay`, `transportCondition`, `transportHours`) | `marketsToolEntries` order 66, `M/A/E`, livestock-gated | Processor standing gate → sale gate → processor slots → state grade → welfare/transport/certification multipliers → receivable | Sheep `payoutPerHead = round(20_000 × gradeMultiplier(sheepGrade))`; head removed; scheduled `processing` receivable | source-verified: `tools/registry/markets.ts:1416-2018` |
| Shared sale gate | `livestockSaleGate` | clinical sickness, arrival standstill, disease quarantine, bought-in quarantine, material-vector, standstill/control zone, withdrawal, deadstock, certificate, broiler maturity | Stable codes + `livestockSaleEnablingTool` | source-verified: `engine/livestock-sale-gate.ts:471-755` |
| Processor capacity | `processorCapacityForState` / `withProcessorSlotBooking` | Daily head capacity and persisted slot ledger refuse before head/value removal | `extendedSystems.processorSlotLedger` | source-verified: `lat.md/livestock-systems.md#Movement, processing, and reportables`; `markets.ts:1583-1615, 1940-1951` |

## Trace

1. **Exposed.** Each outlet is one registration. `sell_product`, `send_to_processing` and
   `manage_herd_work` are livestock-gated; `manage_livestock`, `process_livestock` and
   `shear_wool` are always registered.
2. **Reachable.** Cash, inventory, capacity and gates are checked before mutation. The
   opening layer herd makes the livestock domain live on day 1.
3. **Executed.** Every outlet routes through the shared gate (live/auction/processor) or
   the lot gate (product/processing). Head removal uses `removeHeadAndValue` or
   `removeHead` with movement rows.
4. **Effective.** Wool sells at catalog × grade; lamb at catalog × weight; live head at
   the cull quote; processing at flat per-head. Ledger posts cash or receivables, and
   inventory/livestock book values move.
5. **Observable.** Receipts publish grade, multipliers, gates, ignored args, capacity and
   standing deltas.
6. **Settled.** Sale proceeds post once; processor pickups settle through the scheduled
   receivable; NAV reads the same ledger and inventory.
7. **Repeatable.** Annual wool gate and herd head bound repetition; processor capacity is
   daily and persisted.

## Source-derived 365-day margin sketch (arithmetic, not a run)

Assumptions, all from source constants: 8 ewes at 25,000c (`animals.json`);
daily feed 2 kg/head (`animals.json`); nominal feed 30c/kg
(`livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG`); pasture supplies up to 60% of
daily need when assigned (`livestock-tick-helpers.ts#pastureIntake`);
cull price 397c/kg at condition 3 (`DEFAULT_CULL_PRICE_CENTS_PER_KG`, `cullValueCents`);
processor 20,000c × grade (`markets.ts:1713`); wool 8 lb/head × 113c
(`WOOL_LB_PER_SHEEP_SHEARING`, `WOOL_CENTS_PER_LB`); ewe gestation 147 days with a 1.5-lamb
average litter (`BREEDING_WINDOWS`, `REPRODUCTION_CURVES.ewe`).

| Line | Cents | Note |
| --- | ---: | --- |
| Buy 8 ewes | −200,000 | one-time |
| Stored feed, 365 d (pasture covers 60%) | −70,080 | 8 × 2 kg × 0.4 × 365 × 30c |
| Winter hay/silage top-up | −25,000 … −50,000 | non-growing season ration (2 kg hay + 1 kg silage/head/day) |
| Wool clip | +7,232 | 64 lb × 113c, one clip |
| Processor sale of the 8 ewes | +160,000 | 20,000 per head at grade A after the first tick |
| Offspring (≈2 calvings/yr, 1.5 litter per herd event) | +40,000 … +60,000 | 2–3 head at the flat processor price |
| **Sketch net** | **≈ −68,000 … −113,000** | before any breeding-stock replacement or capital |

The sketch shows the structural problem: at published constants the wool clip (7,232c)
is small beside the flock's cost of carry, and the only material revenue is per-head
processor money that does not depend on the lamb ever growing. It is not a run result and
does not establish persona profitability.

## Gaps recorded at this stage

- **Flat sheep processor payout.** `send_to_processing` prices sheep at
  `round(20_000 × gradeMultiplier(sheepGrade))` per head with no carcass weight and no
  maturity gate (`markets.ts:1712-1714, 1633-1649`), so a newborn lamb and a mature ewe
  settle nearly the same. `process_livestock` instead prices lamb by catalog weight
  (`animal-care.ts:1332-1340`), so the two lamb outlets disagree (SRL-03).
- **`process_livestock` accepts `wool` (and `manure`) as products.** For `wool`, the lot
  is priced by `livestockProductLotAmounts` from live weight (80 kg default → 176 lb/head
  at 113c = 19,888c/head) instead of the fleece yield (8 lb/head = 904c), and the call
  bypasses `woolLastShearYearIndex`/`applyWoolClip` entirely. `source-verified`:
  `animal-care.ts:1188-1209, 1332-1340`; `animals.json` sheep products include `wool`;
  `animal-enterprises.ts:160-195` (SRL-02).
- **Lamb processing is unreachable for a bought flock.** Because `weanedSaleProductId`
  maps sheep to `lamb`, `process_livestock product=lamb` requires `weanEligibility`, which
  needs age ≥ 90 days; a bought sheep herd has no age stamp and never ages (SRL-01), so
  the call returns `WEAN_NOT_READY` permanently. `manage_livestock action=wean` is blocked
  by the same gate. `source-verified`: `animal-care.ts:1218-1257`;
  `livestock-growth.ts:269-346`; `registry-livestock-followups.ts:1494-1551`.
- **Weighing in the purchase-day window inflates sheep weight.** `runWeighSession`
  defaults an absent weight to `DEFAULT_CULL_WEIGHT_KG.sheep` = 80 kg rather than the
  25 kg age-curve wean weight (`herd-work.ts:379-384`;
  `livestock-breeding.ts:113-121`; `livestock-growth.ts:113-124`); after the first Night
  tick the herd carries the 25 kg curve weight (`livestock-tick.ts:1776-1790`)
  (SRL-07).
- **Auction and live cull can settle below the purchase price for an unwimproved flock**,
  which is internally consistent but worth noting beside the flat processor price.

## Stage verdict

**Partially functional.** Every outlet is registered, gated and ledger-settled with
caller-price rejection and capacity control. But the sheep outlets price the same animal
three different ways (live weight, flat per-head, carcass weight for wool), the lamb
processing chain is unreachable, and the source-derived margin is negative for a
growth-based flock.
