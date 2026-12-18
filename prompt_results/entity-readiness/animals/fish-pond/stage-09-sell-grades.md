# Stage 9 - When to sell, price by grade, unsellable and low-grade fish

## Verdict

**Functional for every lot the engine can currently produce**, with caveats. `sell_fish` is the sole fish outlet; it reads grade and weight from the persisted lot, prices at the catalog 500c/lb times the A/B/C multiplier (1.1/1.0/0.85), accepts grade C at the discount, ignores caller prices, honours the lien guard, and cannot sell the same lot twice. There is no disposal or diversion path for a fish lot that becomes unsound, and the caller-named `lotId` is silently ignored.

**FP-06 does not reproduce**: grade-C lots are saleable in current source (contradicting the previous audit and `lat.md/livestock-systems.md:135`).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `sell_fish` order 152, domain `markets`, `M/A/E`; schema admits `quantityLb` | source-verified | pass |
| Reachable | Any positive integer `quantityLb` up to the summed fish lots | source-verified | pass |
| Executed | `sellFish` (`animal-enterprises.ts:1548-1655`) iterates fish/lb lots and consumes them | source-verified | pass |
| Effective | `perLb = lot.valueCents/lot.quantity`; `quote = 500 * FISH_GRADE_MULTIPLIER[grade]`; payable `= min(perLb, quote)` via `settledLotPriceCents`; no caller price | source-verified | pass |
| Observable | Returns `revenueCents`; ledger memo `Aquaculture sale` | source-verified | pass |
| Settled / durable | `cash` debit / `livestock_sales` credit `revenueCents`; lot removed or reduced | source-verified | pass |
| Unsellable fallback | No fish disposal tool; a hold/quarantine/unsound fish lot could never clear. Unreachable today because no fish lot acquires those stamps | source-verified | partial |
| Double sale | Lot is spliced/reduced inside the call; no second sale of the same pounds | source-verified | pass |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `sell_fish` - tool-specific keys `action`, `quantityLb`; `COMMON_TOOL_ARG_KEYS` also admits `lotId`/`lot_id`, which the handler ignores. |
| Registration / availability | `cropAnimalExpansionToolEntries`, order 152, domain `markets`, `M/A/E`. Not in `LIVESTOCK_ONLY_TOOLS`, so always offered. |
| Handler | `sellFish` (`animal-enterprises.ts:1548-1655`). |
| Engine mutation | Filters `productId==='fish' && unit==='lb'`; checks `fishLienSaleGuard`; refuses the sale when any fish lot has `quantity<=0` or grade `dead`; checks total availability; runs `fishLotConsumptionBlock` per lot; consumes lots; posts the ledger; rewrites `finance.cashCents`. |
| Scheduler / Night caller | None (day sale). |
| Persisted state / invariants | Inventory lot ids unique and quantities/values non-negative; `assertStateInvariants` does not have a fish-specific double-sale stamp, but removal is atomic within the call. |
| Observation / alert | `fishOutletRefusalAlerts` (`observe-alerts.ts:2592-2612`) uses the same `fishLotConsumptionBlock`. |
| Ledger / NAV | `cash` debit / `livestock_sales` credit (`animal-enterprises.ts:1633-1640`). Inventory drops by `take`; NAV moves from inventory to cash at the same price when the lot was priced at the quote. |
| Exact source symbols | `sellFish`, `fishLotConsumptionBlock`, `FISH_GRADE_MULTIPLIER`, `FISH_CENTS_PER_LB`, `fishProvisionalPrice`, `fishLienSaleGuard`, `settledLotPriceCents`. |
| Evidence class | source-verified |

## Price arithmetic (per lb)

| Grade | Harvest value | Sale quote | Payable |
|---|---|---|---|
| A | 500 x 1.1 = 550 | 500 x 1.1 = 550 | min(550, 550) = 550 |
| B | 500 | 500 | 500 |
| C | 425 | 425 | 425 |
| unknown/undefined | lot value | 500 | min(lot value, 500) |

The multiplier is applied exactly once because harvest value and sale quote carry the same factor and settlement takes the minimum. A catalog price change after harvest can only lower the payable (book value caps upside) - an asymmetric but documented cost-basis rule (`lat.md/enterprise-economics.md:41`, committed-artifact).

No other cash outlet can settle a fish lot: `sellSpotLot` resolves an authoritative market quote and throws `UNPRICED_CROP` when none exists (`engine/markets.ts:1014-1031`), and fish has no market price profile or product row. `sell_fish` is therefore the sole lawful fish outlet, as its description states.

## Findings

- **FP-36 (Low, stale premise)** - `lat.md/livestock-systems.md:135` says `fishLotConsumptionBlock` "blocks grade-C lots" and `lat.md/environmental-systems.md:41` says it "refuses degraded fish lots". Current source accepts C: `'C'` is not in `UNSOUND_LOT_GRADES` (`food-safety.ts:530-539`), fish is not residue-tested (`17-27`), and traceability is explicitly relaxed (`animal-enterprises.ts:1540-1545`). The committed test `FP-02` also asserts C sells. Fix the prose, not the engine. Regression: a C lot sells at 425c/lb.
- **FP-35 (Low)** - `sell_fish` admits `lotId` (common schema) but ignores it without echoing it, and consumes lots in inventory order. With an A lot and a C lot in inventory the agent cannot choose which grade to sell; a partial sale can mix them. Fix: either honour a named lot or reject/echo `lotId`, and publish per-lot proceeds. Regression: positive - selling by named lot consumes exactly that lot; negative - an unknown lot id is refused.
- **FP-21 (Critical)** - a fish lot blocked by the shared gate returns `UNSOUND_LOT`/`RESIDUE_HOLD_ACTIVE`, which are unregistered and become harness errors; `DEAD_FISH_NOT_SALEABLE` is unregistered too.
- Note: `DEAD_FISH_NOT_SALEABLE` is a refusal with no enabling path, and one dead or zero-quantity fish lot blocks the sale of every other fish lot. No engine path writes such a lot today, so it is a latent dead end rather than a live one.

## Proposed regressions

- Positive: A, B and C lots each sell at 550/500/425c/lb and post exactly that cash to `livestock_sales`.
- Negative: a caller-supplied price or grade argument is rejected or ignored, and the same lot cannot be sold twice.
