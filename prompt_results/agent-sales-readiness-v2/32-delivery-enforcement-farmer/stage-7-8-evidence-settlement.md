# Stage 7-8 - Evidence and settlement

Compare cash, receivables and standing across the two runs, and decide whether the mechanic is cosmetic.

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cash delta (enforced vs default) | `sellSpotLot` vs `settle_elevator` posting | source-derived | Enforced defers cash to the ticket; default posts immediately |
| Standing | `recordBuyerSale` and delivery-miss standing (market-system.ts:889-931; markets-tool-sell-spot.ts:824-861) | source-verified | Real |
| Two-run comparison | not re-probed | - | **Not re-probed** |

## Trace

The seam is not cosmetic: in the enforced path cash waits for a completed haul and ticket, and a missed window docks standing; in the default path cash posts at the offer with no haul. The difference is a real timing and compliance difference, conditional on the bypass being fixed.

## What is broken/missing

I could not run the two fixed-seed seasons, so the cross-run cash comparison is source-derived only. A probe should run seed 42 both ways, call `sell_spot` on the same lot, and assert: default -> cash rises immediately; enforced -> `DELIVERY_REQUIRED` (or `DELIVERY_SCHEDULED`) with cash unchanged until `settle_elevator`.
