# Stage 8 - Settlement and evidence: does the value land in cash, receivables, NAV or standing?

**Question:** does a fixed-seed 365-day year show the certification value actually landing in
cash, receivables, NAV or buyer standing - or is the mechanic cosmetic?

## Where the value lands in code

| Outlet | Posting | Evidence |
|---|---|---|
| `sell_spot` | cash / crop_sales via `sellSpotLot` | `markets-tool-sell-spot.ts:757-785`; `engine/markets.ts:932-1131` (`revenueCents` posted `:1044-1091`) |
| `sell_direct` | cash via `sellSpotLot` plus a labour debit | `market-channels.ts:1258-1306` |
| `settle_elevator` | cash / crop_sales on the ticket | `logistics.ts:1880-1935` |
| `settle_specialty_contract` | cash / crop_sales, premium added to payable | `markets-specialty.ts:1776-1808` |
| `sell_product` | cash through the livestock-product settlement stage | `registry-livestock-sales.ts:1226-1230` |
| `send_to_processing` | **receivables** (scheduled processor payout) | `markets.ts:1891-1913` |

NAV: the enrolment fee is carried as `certificationNavCents` (`engine/scoring.ts:861-870`)
with a holding haircut of 1 and a forced haircut of 0 (`:1073-1075`, `:1105`). Buyer standing:
certification itself does not move it - standing is written by sales and delivery outcomes
(`engine/buyer-standing.ts`, `recordBuyerSale` in the spot path), and a certification audit
writes a compliance violation, not a reputation event (`recordViolation`,
`engine/compliance.ts:1064-1098`).

## Committed fixed-seed evidence

`docs/reference/scripted-year-baseline.json` records the scripted scenario
`certification_welfare_sale` at seed `1` (`:176-208`): outcome `completed`, profit +8,148
cents, `targetAccount: cash`, `targetValueFlowCents: 46,000`, ledger balanced, tool codes
`apply_certification OK`, `get_welfare_report OK`, `end_phase OK` x2, `sell_spot OK`. The
scenario's steps are `src/farmbench/runner/scripted.ts:809-832`: apply `organic_transitional`
on 10 acres, then sell 100 bu of corn - **with no `log_certification_record` call**.

Because `resolveCertificationSale` pays only with `requireRecords: true`
(`certifications.ts:1132-1150`) and `certificationRecordsComplete` is false with zero records
(`:594-625`), that committed sale necessarily earns **no certification premium**. The
published target cash flow corroborates it: `targetValueFlowCents` is 46,000, exactly
`100 bu x 460 cents/bu` (the catalog corn base price, `catalog/data/crops/corn.json:64-68`),
with no premium line. It proves the application and sale paths run and cash moves; it does
not prove the premium lands.

The lens counterfactual for this persona (`docs/reference/scripted-year-baseline.json:1106-1113`,
lens `23-certification-premium-farmer`, seed 3, cash delta 13,948 cents, pass) is a **proxy**:
`runner/lifecycle-drivers-environmental.ts:1272-1278` builds it with `marketLens('...',
'market.corn premium', 560, 300, ...)`, i.e. it patches the corn market price, not the
certification premium. It cannot evidence this mechanic.

## What a real 365-day probe would need

1. Enrol `organic_transitional` (40 acres, fee 60,000 cents).
2. Complete two field operations and file two distinct corroborated records before selling.
3. Sell a covered crop and compare `certificationPremiumPct` / `revenueCents` with and without
   the claim on the same seed.
4. Sell with incomplete records on a day whose draw fires (seed 1: day 3 for `CERT-0-1-1`,
   per the probe in [06-audit-failure.md](06-audit-failure.md)) and verify the suspension, the
   50,000-cent fine, and a 0 premium on the next sale.

No such 365-day dispatcher run was executed in this audit (operator constraint: no test suite).
The only runtime probe here is the fixed-seed RNG draw.

## Assessment

**Works.** The premium is a real multiplier on a real settled price at six outlets, and the
cash posting is the same one every other sale uses - the mechanic is not cosmetic.

**Broken / missing.**

- The magnitude is wrong (F-01): a normal certified sale earns hundredths of a percent, so a
  full year at realistic volumes cannot repay the fee; a split-lot seller can.
- No committed artifact records a paid certification premium; the one committed certified
  sale withholds it (above).
- NAV treats the fee as an asset in the holding basis and subtracts it again on suspension
  (F-09).
- Buyer standing is untouched by certification, so the "buyer-standing effect" is limited to
  the ordinary sale/delivery deltas.

**Fix.** Correct the proration, add a per-application premium cap, and commit a scripted
certified-sale fixture that files records and asserts the premium line, the suspension and
the fine in cash, receivables and NAV.
