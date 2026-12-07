# Stage 10 — Sale economics by quality grade (barley)

**Stage question:** Do every barley outlet settle from persisted truth with a 450¢/bu feed reference and a malting premium, no caller price, consistent freight/shrink/dockage, and a 0.8× fallback for a rejected malting lot without paying malting for Fusarium/DON?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `sell_spot`, `sell_product`, contract/elevator tools registered. |
| Reachable | ✔ | source-verified | Harvested lot + outlet. |
| Executed | ✔ | source-verified | Handlers call settlement authority. |
| Effective | ✔ | source-verified | Grade discount, DON refusal and fallback change cash. |
| Observable & recoverable | ✔ | source-verified | Specific refusal codes. |
| Settled & durable | ✔ | source-verified | Ledger posts once. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`sell_spot`/contract → `markets-tool-sell-spot.ts`/`markets-specialty.ts` → `assertLotSaleable` → `settledLotPriceCents` (`market-sale-paths.ts:474`) → `buildSettlementTicket` (`elevator.ts:916`) → `postLedgerEntry` → cash/receivable → NAV.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Feed bid 450¢/bu | `barley.json` `base_price.amount_cents = 450` | source-verified | Present |
| Malting premium 150¢ | `src/farmbench/engine/market-sale-paths.ts:713` `MALTING_PREMIUM_CENTS_PER_BU` | source-verified | Applied in specialty/logistics/quotes |
| Feed discount 40¢ | `market-sale-paths.ts:714` `MALTING_FEED_DISCOUNT_CENTS_PER_BU` | source-verified | Present |
| Grade discounts | `market-sale-paths.ts` `GRADE_DISCOUNTS` (malting 0, feed 0.12) | source-verified | Present |
| DON forces sample | `market-sale-paths.ts:509-519` (`donRisk >= MALTING_DON_REJECT_RISK_PCT → sample`) | source-verified | Present |
| Germination <95 → feed | `market-sale-paths.ts:512` | source-verified | Present |
| Barley contract-discounted | `src/farmbench/engine/timing-curves.ts:1041` `CONTRACT_DISCOUNTED_CROPS` | source-verified | Present |
| Fallback 0.8 | `src/farmbench/engine/timing-curves.ts:1111` | source-verified | Present |

## Source-verified specifics

- `settledLotPriceCents` refuses a high-DON lot to `sample` and a malting-grade lot with germination <95 to `feed`, regardless of a caller label.
- Malting premium (150¢) is added in the specialty/quote channel (`markets-specialty.ts:1524`, `logistics.ts:1796`), not inside `settledLotPriceCents`; a malting lot sold at plain spot earns the US No. 1 price with no premium.
- Without a signed buyer, barley uses `spot_fallback` at 0.8× (`contractSettlementMode`), not a hard no-sale.

## Gaps

- Because B-01 typically stamps `feed` at harvest, the malting premium is rarely reachable even through the specialty channel.
- No runtime proof that every outlet charges the same freight/shrink/dockage; the shared ticket is source-verified only.
