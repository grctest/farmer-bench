# Path 3 — buyer / channel switching

## Claim under test

Prompt §3.3: changing buyer or channel must not reset the withdrawal or residue obligation.

## What the code does [SV]

- Withdrawal state lives on the herd (`herd.treatments`) and is read from state by `checkLivestockSaleAllowed` (`livestock-health.ts:92-136`), `saleGateForHerd` (`livestock-cohorts.ts:1493-1628`) and `matchingWithdrawalActive` (`food-safety.ts:70-95`). None of these functions takes a buyer id or channel argument.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` resolves a delivery destination and buyer standing (`:157-171`, `:270`) but the livestock sale gate is invoked separately by `animal-care.ts:1110` and `registry-livestock-depth.ts:259,468` with only herd/clock inputs. No code path writes a treatment shorter when `buyerId` or `channel` changes.
- Buyer standing (`buyer-standing.ts#getBuyerStanding`) reads reputation, delivery standing and blacklist; it does not read or write `herd.treatments`.
- `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` is likewise keyed only on product id and apiary state, not on buyer.

## Observed state changes / rejection codes / score effect

- Switching buyer/channel leaves the withdrawal clock unchanged; a blocked herd remains blocked at every outlet that calls the herd gate.
- Caveat: outlets that do not call the herd sale gate at all are outside this path; see `reportable-standstill.md` for the radius-check gap.

## Bottom line

**Guarded** (source-verified; no session probe). Buyer switching does not reset a withdrawal.
