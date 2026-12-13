# Gate 8 — Valued and refused correctly

Repair, resale, auction and collateral consume the same condition and history; caller price or condition cannot mint value. Evidence class: **source-verified**.

| Case | Verdict | Evidence |
|---|---|---|
| Capability refuses unserviceable kit | **Pass** | `machineCapabilityVerdict`: `MACHINE_OUT_OF_SERVICE` for condition ≤ 0/outOfService, `DUE_SERVICE` for overdue clocks, `MACHINE_LAID_UP`, lease expiry, truck double-booking, header grounding, cold start, fuel reserve (`machine-capability.ts:110-300`). |
| Repair quote and charge agree | **Pass for the direct tool** | `machineRepairQuote` is the one record: `partsCents + labourCents = totalCents` and the ledger posts exactly that (`machinery-repair.ts:307-439`). |
| Repair cost is proportional to value restored | **Fail** | See F09-01: resale-at-condition basis floors at 1 cent at condition 0; the shop path uses the full basis. |
| Service restores only what it repairs | **Fail** | See F09-02: full condition restore for a flat fee. |
| Resale quote reflects condition and hours once | **Pass** | `machineSaleQuoteCents` = `realisticResaleValueCents` (condition once, hours/age depreciation, 25% haircut); `withRecomputedResale` is the single condition write. |
| Auction cannot mint above book | **Pass** | `auctionRealisedGrossCents` = book × condition × hours × age × noise; reserve check; commission 3% + 15,000 c transport in `auctionSettlement`. |
| Collateral consumes condition | **Pass** | `resolveCollateralValueCents` reads resale; pledged machine sale refused by `lienSaleGuard`. |
| Caller condition/price ignored | **Pass** | repair tool derives condition gain from state and clamps at 100; sale/auction tools echo price-like args in `ignoredArgs`. |
| Leased machine cannot be sold | **Pass** | `realisticResaleValueCents` returns 0 for leased; capability `MACHINE_NOT_DELIVERED` on expiry; auction refuses leased. |

## Verdict

Gate 8 does **not** fully pass: the condition/value consumption is shared, but the repair price is not a function of the value restored at low condition (F09-01), and maintenance can heal condition cheaply (F09-02).
