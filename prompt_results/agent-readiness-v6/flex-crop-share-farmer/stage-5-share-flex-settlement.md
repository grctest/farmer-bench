# Stage 5 — Crop-share and flex settlement

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `settle_crop_share` with `leaseId` and structure-derived inputs compute crop-share bushels/price/share/input-cost and flex revenue/trigger/bonus, schedule items, post Night splits, and keep caller economics out?

## Trace

| Element | Value |
|---|---|
| Public tool | `settle_crop_share` (`leasesToolEntries`) |
| Engine | `src/farmbench/engine/lease-engine.ts#cropShareSettlement` (512), `#leaseStructureSettlement` (557), `#flexLeaseRentCents` (624), `#settleDueCropShare` (1160), `#CROP_SHARE_KIND` (1119); `src/farmbench/engine/leases.ts#cropShareSettlementCents` (30) |
| Scheduling | crop-share: scheduled `amountCents` is **gross revenue** (`leases.ts:1860`) while the landlord receives 50% (`landlordSharePct = 0.5`); flex: scheduled `amountCents` is `agreement.annualRentCents` (`leases.ts:1727`) while landlord settlement can be higher (`max(settlement, annualRentCents)`)
| Settlement | `settleDueCropShare` splits the amount between landlord and tenant, releases lot reservations (`market-sale-paths.ts#cropShareReservedQuantity`), and reports a shortfall if storage loss leaves too few bushels
| Payable wall | `PAYABLE_SCHEDULED_KINDS` includes `CROP_SHARE_KIND`, so the wall uses those (wrong) amounts (FL-5)
| Caller inputs | quantity/price validated against the lot and market quote; caller cannot set the landlord share
| Persisted state | scheduled items, funds (`cropshare_*` keys), inventory lots
| Ledger/NAV | split postings at Night
| Invariant | scheduled/finance invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable **partial** (pending settlements quoted, wall wrong); Settled pass; Repeatable pass.
