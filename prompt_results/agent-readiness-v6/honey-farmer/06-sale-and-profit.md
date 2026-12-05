# 6 Sale and profit — honey channels, 365-day reconciliation

Evidence: source-verified mechanism; committed-artifact baseline is mixed-driver (not apiary); economic **Not verifiable**; runtime not probed.

| Outlet | Exact source | Gates / settlement |
|---|---|---|
| `sell_product` (spot/auction/processor) | `tools/registry/markets.ts:728` → livestock path `sellLivestockProduct` (`registry-livestock-sales.ts:473-475,492-531,565,978+`) | `honeyTradeBlocked` first (withdrawal/residue, `registry-apiary-harvest.ts:36-59`); channel whitelist spot/auction/processor, auction only in nectar season (`:492-530`); lot food-safety holds (`:545-556`); integer lb qty ≤ available (`:593-599`); price = catalog base × state grade multiplier (`honeyQualityMultiplier:206-224`, caller grade can only worsen) × buyer standing premium; caller price args ignored (markets description `:733`) |
| Buyer standing gate | `registry-livestock-sales.ts:980-1039` | authoritative band = min(derived-from-settled-contracts, persisted worst) (`:995-1003`); capacity preferred 2000lb / reliable 500lb / else 100lb (`:1004-1009`); oversize → gate rejection w/ saleableLb, **state returned pre-audit** (`:1019-1039`) — non-destructive |
| Other outlets | `manage_bees sell_honey/sell/trade`, harvest+sell (`tools/livestock/apiary.ts:28-37`); cull path (`registry-livestock.ts:2564`) | all call `honeyTradeBlocked` before cash/inventory (lat `tool-plumbing#Bees and apiary`) |
| Oversupply/carryover | `bees.ts#resolveHoneyOversupply:504` (discount share + carryover cents/lb/week, lat `livestock#Apiary`) | tick-applied; storage charges via `storage` action |
| Ledger/NAV | harvest lot value posted inventory/livestock_sales; sale posts cash/receivable once, inventory reduced; `scoreFarmRun:1033`; apiary contracts invariant `invariants-livestock.ts` | balanced postings; colony honey in NAV via hive value + inventory lots |

Dead hint (HNY-V6-04 Low): `markets.ts:804-818` withdrawal rejection names `enablingTool:'extract_honey'` — no such registered tool (grep-verified); correct recovery is `manage_bees action=harvest` after withdrawal (as `honeyTradeBlocked` itself says).

Profit: no fixed-seed apiary-only year is published. Costs that must reconcile: hive purchase (`hive_value_cents`), feed/water-haul, Varroa calibrated cost, extraction labour (see HNY-V6-01 — currently caller-settable to 0, so *any* future apiary baseline using default args overstates margin unless wage is fixed), storage/cleaning, contract booking/delivery settlement. HNY-01 (historical High) **still open**. Second harvest/sale cycle unprobed (and, per HNY-V6-02, repeat-harvest semantics are defective). Verdict split: **Technical Partial; Economic Not verifiable.**
