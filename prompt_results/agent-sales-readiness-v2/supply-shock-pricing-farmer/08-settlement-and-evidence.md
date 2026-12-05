# 08 — Settlement and evidence (prompt §3.8)

Question: does a fixed-seed 365-day year show the re-quote landing in cash,
receivables, NAV or buyer standing, or is the shock cosmetic?
**Evidence: source-verified chains only — no 365-day probe was run
(operator override).** The committed scripted baseline (`README.md:3`,
seeds 1–3 ≈ −23.0M/−27.5M/−16.6M cents) is **historical/committed-artifact**
evidence of overall run economics, not shock attribution.

## Where the money lands (traced)

| Leg | Posting | NAV effect |
|---|---|---|
| Order at shocked price | `placeInputOrder:903-915` debit `prepaid_expenses` / credit `cash`; `finance.cashCents` refreshed from ledger (`:954`) | Cash ↓, prepaid ↑ (NAV-neutral at posting) |
| Delivery (next morning tick) | `deliverDueInputOrders` (`input-market.ts:1029`, morning phase only, called by `market-system.ts:853`) debit `inventory` / credit `prepaid_expenses` at `order.amountCents` | Inventory carries the shocked cost as its value basis |
| Rationed pending order | `revalidateSupplyShockExposure:451-464` debit `cash` / credit `prepaid_expenses` refund; quantity shrunk (`:481`) | Cash restored pro-rata; shortfall is real |
| Supplier standing | `withSupplierSettlementStanding` (`input-market.ts:960-968`, once per order) credits supplier reputation; cancellation docks −1 (`cancelInputOrder:444`) | Future fills/fees move (`:669-672`) |
| Crop sale after shocked inputs | `sellSpotLot:928-942` debit `cash`/`receivables`, credit `crop_sales`; tool adds friction (`markets-tool-sell-spot.ts:703`) and `recordBuyerSale:696` | Profit hit lands here: inputs cost more, sale price unshocked (04) |

Night: shocks advance on the `supplyShocks` tick (`systems.ts:198`) and
revalidate inside the market tick; deliveries land at the morning tick
(`market-system.ts:853`). Observation: paid amount is visible in
`get_input_market` (`inTransit`, ETA) and order results
(`unitPriceCents`, `priceMultiplier`, `commodityMovePct`,
`priceShockApplied`); sale proceeds in `sell_spot` result + ledger memo.
Invariants: `assertSupplyShocks` (invariants-advanced-systems.ts:951)
guards record shape; ledger balance is enforced by `postLedgerEntry`.

## Verdict on "cosmetic?"

Not cosmetic on the input side: shocked orders post materially different
cash/prepaid/inventory amounts, rationed orders refund, and standing moves.
Cosmetic-to-absent on the output side by design: no sale proceeds line ever
contains a shock multiplier (04). A 365-day `--seed 1` run would show the
shock only if seed 1 rolls one (≈66% of years roll none at p≈0.34/yr) — the
operator-barred probe is **not** claimed; this stage is Pass (input) /
Fail (output lens) on source evidence alone.
