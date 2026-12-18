# Stage 3 — Premium constants: are the malting constants consumed by a payment?

## What the docs say

- `lat.md/enterprise-economics.md:39-41`: `MALTING_PREMIUM_CENTS_PER_BU` (150) and
  `MAX_IP_PREMIUM_CENTS_PER_BU` (500) are published premiums; sale paths resolve a lot's
  settled value and apply an extended grade table so IP, malting, honey and grade premiums
  reach cash rather than only NAV or response data.
- `lat.md/marketing-channels.md:15-19`: settlement clamps caller discounts and prices from
  engine state; a premium quote alone never pays a nonconforming lot.
- `lat.md/compliance-trade.md:73-77`: malting programmes pay for documentation and
  discipline; `maltingBarleySettlementCents` pays contract price only on spec.

## What the code actually does

Definitions:

- `src/farmbench/engine/market-sale-paths.ts#MALTING_PREMIUM_CENTS_PER_BU = 150`
  (line 721)
- `src/farmbench/engine/market-sale-paths.ts#MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40`
  (line 722)
- `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (line 723)

Live consumers (grep-verified, not just exported):

| Constant | Consumer | Posted effect |
|---|---|---|
| `MALTING_PREMIUM_CENTS_PER_BU` | `src/farmbench/tools/registry/markets-specialty.ts:1529` (`contractPrice = price + 150`) | payable cash in `settle_specialty_contract` |
| `MALTING_PREMIUM_CENTS_PER_BU` | `src/farmbench/tools/registry/logistics.ts:1852` (`contractPriceCents: price + 150`) | payable cash in `settle_elevator` |
| `MALTING_PREMIUM_CENTS_PER_BU` | `src/farmbench/tools/registry/quotes.ts:394` | read-only `get_quality_schedule` |
| `MALTING_FEED_DISCOUNT_CENTS_PER_BU` | `markets-specialty.ts:1527` (`feedPrice = price - 40`) | payable cash |
| `MALTING_FEED_DISCOUNT_CENTS_PER_BU` | `logistics.ts:1855` (`price - 40`) | payable cash |

Both settlement handlers post through a real ledger:

- specialty: `postSpecialtySettlement` (`markets-specialty.ts:1741-1904`) posts
  `cash` debit / `crop_sales` credit and updates `settledLotIds`;
- elevator: `sellSpotLot` (`src/farmbench/engine/markets.ts#sellSpotLot`) posts the sale
  revenue after the malting-adjusted price is computed (`logistics.ts:1923-1941`).

Seed-1 dispatcher probes (see `07-probe.md`):

- malting-grade, spec met: 600 c/bu (450 + 150), cash +60,000 c on 100 bu;
- feed-grade, spec failed: 356 c/bu (396 grade-adjusted − 40), cash +35,600 c;
- feed-grade, spec numbers pass: 546 c/bu (396 + 150), cash +54,600 c.

## What works / what is broken / fix

- Works: both constants change realized cash, not just a readout. The premium and the
  discount are 190 c/bu apart on the same base quote.
- Broken: the "premium" is a flat 150 c/bu regardless of where in the 9–12.5% band the lot
  sits; `maltingBarleyQuality.valueFactor` (0.95-1.08) is priced at harvest but not at
  settlement. The feed discount is also charged to any feed-graded barley at the elevator,
  including lots that were never in the malting programme (`logistics.ts:1826-1865`).
- Fix: reuse one settlement helper in both outlets and scale the premium by the bounded
  quality factor, or explicitly document a flat programme premium.
