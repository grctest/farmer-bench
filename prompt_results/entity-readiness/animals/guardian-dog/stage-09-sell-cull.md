# Stage 9 - When to sell, cull and price by grade

**Verdict: fail.** There is no grade and no legitimate sale price for a guardian dog, but three live-animal outlets exist. The auction outlet **pays cash at (and above) the dog's book value**; the plain `sell` and `cull_livestock` outlets remove the dog for 0c with `OK`. Per the brief's rule, any path that pays cash for a dog is a Critical money-mint defect: **GD-10**.

## What the brief expects

- No legitimate sale price; a sale attempt rejected with a specific, non-destructive code.
- Removal from the farm is disposal/transfer, not a graded sale.
- Aging/injury/ineffectiveness leads to replacement decisions priced at 40,000c/head; `transportWelfare` applies only if a live transfer occurs.
- Any path that pays cash for a dog is a Critical money-mint defect.

## What the source does

### `manage_livestock action=sell` (order 81)

`registry-livestock.ts#sellLivestock` uses `#liveSaleListedPriceCentsPerHead` -> `livestock-breeding.ts#defaultCullPriceCentsPerHead`. The dog has no `DEFAULT_CULL_WEIGHT_KG` and no `DEFAULT_CULL_PRICE_CENTS_PER_KG`, so weight and price both resolve 0 and the function returns 0. `sellLivestock` accepts `priceCentsPerHead = 0` (it only rejects negative), so the sale settles `OK`: the dog head is removed, `livestockSaleBookValueEntries(40_000, {proceedsCents: 0})` writes the 40,000c book value to `losses`, and no cash is paid. If the dog carries a walk stamp, `assertPredationState` then rejects the resulting empty-herd-with-stamp state at the dispatcher (`VALIDATION_ERROR` / `INVARIANT_VIOLATION`), so the destructive zero-sale is only reachable for a dog that was never walked.

### `cull_livestock` (order 92)

`animal-care.ts` cull handler prices the same `defaultCullPriceCentsPerHead` (0c), removes the head (splicing the herd when empty), appends a genetics `culled` record and posts the book write-off. Returns `OK` with `payoutCents: 0`. No cash, but a 40,000c asset is destroyed without a specific working-animal refusal.

### `manage_livestock action=auction` (depth handler) - **Critical**

`registry-livestock-depth.ts#manageLivestockDepth` action `auction` has no species gate. `#auctionBookValueCentsPerHead` computes:

- `fallback = max(1, round(herd.valueCents / max(1, herd.head)))` = **40,000c/head** for a purchased dog.
- `productId = CULL_PRODUCT_BY_SPECIES['guardian_dog']` = `undefined` -> `product` undefined -> `pricePerLb = 0` -> `rawValue = 0` -> `base = fallback` = 40,000.
- `conditionFactor = 0.85 + ((condition - 1) / 4) * 0.3`. A well-fed dog reaches condition 5 (`conditionScoreFromHealth(100) = 5`), so the factor is **1.15** -> 46,000c/head.
- `welfareMultiplier` from `herdWelfare` (>= 0.957 at the 50c floor, 1.046 at welfare 85) -> roughly 44,000-48,000c/head.
- `auctionBidsForState` produces three bids around that base with spread `0.16 * (0.5 + standing/200)` (~0.136). The reserve is 85% of the base, so the highest bid always clears and the auction **always sells**.
- `auctionSale` nets commission (2%), yardage (150c) and 2.5% shrink; `livestockSaleBookValueEntries` posts any excess over book to `livestock_sales` income.

So buying a dog at 40,000c and auctioning it a few days later is a repeatable positive-margin trade (roughly +4,000 to +6,000c/dog before holding feed), and the action is dispatchable even though it is absent from `MANAGE_LIVESTOCK_ACTIONS` (GD-27). `transportWelfare` is applied on this path, so a live transfer does occur.

### Other outlets

- `send_to_processing`: refused `INVALID_SALE` (zero payout) - safe.
- `depopulate`: pays a 50% indemnity only under an active reportable-disease standstill (`livestock-reportable.ts#depopulationPlan`); it is a government indemnity, not a market sale, but it is still a cash path tied to the dog's 40,000c book value worth noting.
- No graded outlet exists for the species.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Live sale | `manage_livestock action=sell` | order 81, livestock > 0 | `#sellLivestock` | head down, movement | `head`, `valueCents`, movement | `OK` at 0c | write-off to `losses` | source-verified |
| Cull | `cull_livestock` | order 92 | animal-care cull | head removed/spliced, genetics record | `head`, genetics | `OK` at 0c | write-off | source-verified |
| Auction | `manage_livestock action=auction` | order 81, depth handler; action unadvertised | `#manageLivestockDepth` | head removed/spliced | movement | `OK` | **cash debit, book credit, margin to `livestock_sales`** | source-verified |
| Processor | `send_to_processing` | order 66 | markets handler | none | none | `INVALID_SALE` | none | source-verified |
| Transport | auction/sell | - | `transportWelfare` | welfare delta | `procedures`/violations | transport data | payout multiplier | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Dog cull price resolves to 0 | source-verified | `livestock-breeding.ts#defaultCullPriceCentsPerHead`, `DEFAULT_CULL_*` |
| Sell succeeds at 0 and writes off book value | source-verified | `registry-livestock.ts#sellLivestock`, `livestock-value.ts#livestockSaleBookValueEntries` |
| Auction fallback uses herd book value | source-verified | `registry-livestock-depth.ts#auctionBookValueCentsPerHead` |
| Condition 5 gives a 1.15 factor | source-verified | `auctionBookValueCentsPerHead`; `livestock-reserves.ts#conditionScoreFromHealth` |
| Auction is dispatchable but unadvertised | source-verified | `MANAGE_LIVESTOCK_ACTIONS` (unused), depth handler |
| Auction is a documented live-animal outlet | committed-artifact | `lat.md/livestock-systems.md:105` |

## Findings

- **GD-10 (Critical):** auction pays cash for guardian dogs at book value or more.
- **GD-16 (Medium):** `sell` and `cull_livestock` accept a dog at 0c with `OK` instead of a specific refusal.
- **GD-27 (Low):** `auction` is absent from the advertised action list.
- Prior **GD-F3** (no species-specific "not saleable" code) remains relevant.

## Fixed-seed comparison (not run)

The probe design: same opening, buy 1-4 dogs, hold 6 days past arrival standstill, `manage_livestock action=auction headCount=<n>`, record cash before/after. Expected from source: cash rises by roughly 44,000-51,000c per dog. It was **not executed**; the arithmetic above is source-derived.
