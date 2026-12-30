# 03 — Premium helper: does a score above 65 raise cash?

Stage question: find the live callers of `welfarePremiumMultiplier` and prove
that a score above the 65 floor lifts the money an agent receives.

## The helper

`src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` (line 74):

- `score < 50`: `round((0.9 + (score / 50) * 0.1) * 1000) / 1000` (0.9 → 1.0)
- `score >= 50`: `1 + min(1, max(0, (score - 65) / (100 - 65))) * 0.08`
  → `1.0` at 50–65, `1.05` at 87, `1.08` at 100.

Constants: `WELFARE_MINIMUM_STANDARD = 50` (line 21),
`WELFARE_PREMIUM_FLOOR = 65` (line 24), `WELFARE_MAX_PREMIUM = 0.08` (line 27).

## Live callers (no dead seam)

| caller | path to cash / value |
|---|---|
| `src/farmbench/tools/livestock/registry-livestock-sales.ts:1194-1195` | `welfareMultiplier` → `settlementStageMultiplier` (line 1348) → `baseRevenueCents` → `revenueCents` → ledger cash (via `sellLivestockProduct`, reached by `sell_product` at `markets.ts:1537` and `sell_direct` at `market-channels.ts:1119`) |
| `src/farmbench/tools/livestock/registry-livestock.ts:2844-2850` | live-head `manage_livestock action=sell`: `priceCentsPerHead = round(procedureAdjustedSaleCents(...) * welfareMultiplier)` → `revenueCents` → cash |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts:412-418` | live-auction `manage_livestock action=auction`: `welfareAdjustedAuctionBaseCentsPerHead` → bid/payout |
| `src/farmbench/engine/livestock-processing.ts:1056` | `processorDeliveryAcceptance`: `priceMultiplier = 1 + (welfarePremiumMultiplier(score) - 1) - weightPenalty`; called by `send_to_processing` (`markets.ts:2233`) and `manage_livestock action=processor_delivery` (`registry-livestock-depth.ts:677`) |
| `src/farmbench/engine/livestock-processing.ts:1180` | `processorTransportSettlement`: `payoutMultiplier = welfarePremiumMultiplier(score) * transport.payoutMultiplier`; used by both processor outlets |
| `src/farmbench/tools/registry/markets.ts:2507` | `publishedWelfareMultiplier` echoed in the `send_to_processing` response next to the applied `welfareMultiplier` |
| `src/farmbench/engine/observe-alerts.ts:5061` | per-herd observation `welfare.premiumMultiplier` (readout only) |
| `src/farmbench/engine/livestock-welfare.ts:213` | `herdWelfare().premiumMultiplier` (readout only; feeds the certification card) |

The suspected "advisory-only seam" is **refuted**: the helper is multiplied into
the settled amount, not just displayed.

A second, distinct premium stacks on top of it: the
`welfare_certified` **certification** program (`premiumPct: 8`) is multiplied in
`settlementStageMultiplier` as `(1 + certificationPremiumPct / 100) *
welfareMultiplier * ...` (`registry-livestock-sales.ts:1348-1352`). It requires
enrolment and records, and is not the score-based premium.

## Runtime evidence (`--seed 1`)

Arm `SELL_HIGH` (care actions push the herd to score 87 first):

```
welfareBeforeSale: score 87, band "excellent", premiumMultiplier 1.05
sell_product { product:"eggs", quantity:12 }
  -> priceCentsPerUnit 320 (catalog), welfareScore 87,
     welfareMultiplier 1.05, revenueCents 336, frictionCents 1,
     netRevenueCents 335
  -> cash 9,857,694 -> 9,858,029 (delta +335)
```

Arm `PROCESSOR_HIGH`:

```
welfareScore 87, welfareMultiplier 1.05,
deliveryAcceptance: { accepted:true, priceMultiplier:1.05 }
payoutCents 1528 vs basePayoutCents 1500
```

Baseline at score 80 (no care) is multiplier 1.034; the same 12-egg sale
returns `320 × 1.034 = 331` (`net 330`). The premium is therefore a real,
per-sale cash difference (5–16 cents per dozen at this scale; it scales with
volume and is up to 8% at score 100).

## Verdict: pass

- `welfarePremiumMultiplier` has live cash callers on every livestock sale path
  (product, live-head, auction, processor delivery).
- The score above 65 measurably raises quoted revenue and cash.
- The score and the applied multiplier are returned in the sale response and in
  the observation.

## Gaps / fixes

- **No pre-sale welfare-adjusted price.** The `sales.saleableLots` quote
  (`netQuoteCentsPerUnit`) is the catalog base and does not include the welfare
  multiplier; an agent must multiply `herds[].welfare.premiumMultiplier` itself.
  Fix: add `welfareMultiplier` and `welfareAdjustedQuoteCentsPerUnit` to the
  sale quote in `observe-views.ts` sales projection.
- **Penalty-side weakness** is covered in [04-penalty-band.md](04-penalty-band.md).
