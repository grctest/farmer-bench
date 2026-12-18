# Gate 8 - Valued and refused correctly

Fish lots must consume the same grade, dead-stock and quantity truth at every
outlet, with no premium relabel or weaker-outlet bypass.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `harvest_fish_pond` (order 151), `sell_fish` (152, markets); no fish buyer channel. |
| Registration and availability predicate | Both unconditional in `M/A/E`; `sell_fish` also runs the tool-level lien guard. |
| Handler | `harvestFishPond` -> graded lot; `sellFish` -> lien guard, dead guard, inventory, per-lot consumption block, graded quote. |
| Engine mutation | Harvest clears the pond and appends the lot; sale consumes lots and posts cash. |
| Scheduler/Night caller | The harvest order is the scheduler's hook and it is settlement-skipped (`scheduler/index.ts:2671-2706`); the tool is the only lot producer. |
| Persisted state | Lot `{id, productId:'fish', quantity, unit:'lb', valueCents, grade, sourcePondId}` (`animal-enterprises.ts:1368-1382`); sale removes or reduces it. |
| Observation/alert | `fishOutletRefusalAlerts` (`observe-alerts.ts:2598-2620`) surfaces `fishLotConsumptionBlock` per lot id; pond grade alert (`1935-1957`). |
| Recovery action | `sample_lot` / `get_food_safety_status` for a blocked lot (no fish-specific recovery path). |
| Buyer/disposal gate | `fishLienSaleGuard` (`engine/lender.ts:924-934`) plus `sellFish` refusals `INVALID_QUANTITY`, `DEAD_FISH_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY`, `UNSOUND_LOT`, `RESIDUE_HOLD_ACTIVE`, `TRACEABILITY_INCOMPLETE`. `buyerChannelGate` is honey-only and not used. |
| Ledger/NAV settlement | Sale: cash debit / `livestock_sales` credit for the settled revenue; inventory lot value removed. |
| Exact source symbols | `fishGrade` (367-373), `FISH_GRADE_HEALTH_THRESHOLDS` (143-146), `FISH_GRADE_MULTIPLIER` (109-113), `fishProvisionalPrice` (81-108), `harvestFishPond` (1287-1449), `fishLotConsumptionBlock` (1540-1545), `sellFish` (1548-1655), `settledLotPriceCents` (`market-sale-paths.ts:476-718`), `GRADE_MULTIPLIERS` (`market-sale-paths.ts:729-737`), `fishLienSaleGuard` (`lender.ts:924-934`). |
| Evidence class | source-verified; committed-artifact for `fish-cents-per-lb` in `PROVISIONAL_REGISTER`. |

## Grade and price truth

- Harvest grade is state-derived from health: A at >= 85, B at >= 70, else C
  (367-373, 143-146). An immature harvest is further capped at B above half
  growth and C below it (1339-1349).
- Harvest value is `round(lb * fishProvisionalPrice().centsPerLb *
  FISH_GRADE_MULTIPLIER[grade])` (1350-1354). The catalog row
  `fish-cents-per-lb` is the runtime authority (`PROVISIONAL_REGISTER`,
  `catalog/provisional.ts:829-837`); the 500c constant is fallback only.
- Sale re-reads the lot grade and applies the **fish** multiplier to the market
  quote, then calls `settledLotPriceCents` with the general grade label
  `US No. 1` (neutral) and `payable = min(book value per lb, graded quote)`
  (1599-1623; `market-sale-paths.ts:686-708`). A and C therefore reach cash at
  1.1x and 0.85x, and the general `GRADE_MULTIPLIERS` table is not applied twice.
- `sell_fish` accepts no caller price; the engine ignores extra args.

## Refusals

| Case | Result | Evidence |
|---|---|---|
| Non-positive / non-integer lb | `INVALID_QUANTITY` | 1553-1555 |
| Pledged fish lot | `SALE_REQUIRES_LIEN_RELEASE` from both tool and engine | `animal-enterprises.ts:1559-1568`; `crop-animal-expansion.ts:672-682`; committed regression `tests/unit/engine/crop-animal-expansion.test.ts:467-491` |
| Any fish lot with grade `dead` or quantity <= 0 | `DEAD_FISH_NOT_SALEABLE` | 1570-1583 - **no persisted producer** (FB-FISH-14) |
| More lb than available | `INSUFFICIENT_INVENTORY` | 1584-1586 |
| Held/quarantined/unsound lot | `UNSOUND_LOT` / `RESIDUE_HOLD_ACTIVE` | `fishLotConsumptionBlock` -> `food-safety.ts:590-625` (codes unregistered, FB-FISH-03) |
| Grade C | **Saleable** at 0.85x | 109-113; committed `animal-enterprises-fish-grade.test.ts:40-61` |

## No bypass

- `fish` is not a catalog product (grep of `catalog/data` finds no `fish`), so
  `sell_product` cannot price it.
- Donation/insurance/salvage/collateral route through `sharedOutletLotBlock`;
  the fish lot carries no origin, seed lot, harvest report or processed-from
  id, so `traceabilityComplete` is false and those outlets refuse
  `TRACEABILITY_INCOMPLETE` (`food-safety.ts:432-455, 980-1002`). This is
  fail-closed, not a weaker outlet.
- There is no fish buyer channel; the honey `buyerChannelGate`
  (`apiary-quality.ts:1015`) has no fish caller.
- The lot `productId` and `grade` are persisted state; no public tool relabels
  a fish lot or raises its grade.

## Gate verdict

**Partially functional.** Grade valuation and the lien gate are coherent and
reach both the tool and the engine, but no fish lot can be produced through
public tools (FB-FISH-01), the dead-stock refusal is not state-backed
(FB-FISH-14), and the shared refusal codes are unregistered (FB-FISH-03).
