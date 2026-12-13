# Stage 9 - When to sell, cull and price by grade: not applicable

**Status: Not functional at source level (source-verified).** A guardian dog has no legitimate sale price, yet the live auction action prices it at book value and pays cash. The cull outlet pays zero. Removal should be disposal/transfer only.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Auction action reachable for a dog | `manage_livestock action:auction` | `registry-livestock-depth.ts#manageLivestockDepth` auction branch: no species restriction; sale gate runs | `herd.head` | result | cash | source-verified |
| Auction base = herd book value when no cull product | auction | `#auctionBookValueCentsPerHead`: `fallback = valueCents/head`; product undefined -> `base = fallback`; weight default 80 kg is unused for price | n/a | n/a | 40,000 c/head basis | source-verified |
| Auction pays cash after fees/spread/shrink | auction | `auctionBidsForState`, `auctionSale`, ledger posting in `registry-livestock-depth.ts` | ledger | receipt | cash + `livestock_sales` | source-verified |
| Welfare premium can raise the basis | auction | `welfarePremiumMultiplier(welfare.score)` applied to the base | n/a | n/a | up to +8 % | source-verified |
| Cull outlet pays zero for a dog | `cull_livestock` | `animal-care.ts` `defaultCullPriceCentsPerHead`: unknown species price 0; no guardian_dog weight/price entry | ledger | n/a | 0 | source-verified |
| Removal is disposal/transfer | `euthanize_livestock`, `predation` disposal | `euthanize_livestock` pays vet + disposal; disposal path | deadstock | notices | cost | source-verified |
| Replacement cost is the acquisition price | `buy_livestock` | 40,000 c/head | n/a | n/a | cash | source-verified |

## Trace

The brief's identity is that a dog is a cost, never revenue. In source, the `auction` action treats every herd uniformly: it gates sale, computes a per-head book value (the 40,000 c purchase basis, since there is no dog cull product to price), runs a bid ladder around that basis adjusted by welfare, applies commission (200 bps), yardage, 2.5 % shrink and transport, and posts cash plus a sale movement. With a welfare premium above 1 the gross bid basis can exceed 40,000, so the net can approach or slightly exceed the purchase price. The cull outlet, by contrast, pays 0 for a dog.

## Findings

- **GD-04 (Critical):** a guardian dog can be auctioned for cash at book value.
  **Where:** `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
  (auction branch) with `#auctionBookValueCentsPerHead`. **What:** the no-product
  identity is enforced on the product/processor paths but not on the live auction
  path; the dog is priced at `herd.valueCents/head` (40,000 c) times welfare, less
  fees/shrink. Economically this is a book-value recovery (bounded near 40,000 c),
  not an unbounded mint, but the brief classifies any cash path for a dog as
  Critical and the identity is genuinely breached. **Exact fix:** refuse auction
  for `guardian_dog` (and any species without a `CULL_PRODUCT_BY_SPECIES` entry)
  with a specific code such as `NO_SALE_OUTLET`, pointing to euthanize/disposal or
  a transfer action. **Positive regression:** `auction` on a dog returns
  `NO_SALE_OUTLET`, cash and head unchanged. **Negative regression:** a swine
  auction still settles at its graded price.
