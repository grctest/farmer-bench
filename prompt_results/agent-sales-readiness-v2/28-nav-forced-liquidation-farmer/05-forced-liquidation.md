# 05 — Forced liquidation: are haircuts applied to real proceeds?

## Contract (lat.md)

`lat.md/scoring.md`: `forcedLiquidationNav` applies
`FORCED_LIQUIDATION_HAIRCUTS`; `scoreFarmRun` returns both bases and bankrupt
outcomes select the forced basis; `terminalSettlementPosting`
(`src/farmbench/season/attempt.ts#terminalSettlementPosting`) posts the
forced-liquidation payout.

## What the code does

`FORCED_LIQUIDATION_HAIRCUTS` (`src/farmbench/engine/scoring.ts:1163`):
`inventory 0.85, machinery 0.75, structures 0.5, land 0.9, livestock 0.85,
apiary 0.85, growing 0.85, perennial 0.85, receivables 1, prepaid 1, coop 1,
automation 0.6, sensors 0.5, waterRights 0.7, margin 1, ecosystemCredits 0.5,
environmentalQuality 0, certification 0, landEnterprise 1, leaseRent 1`.

Callers of the haircut table / `forcedLiquidationNav` in `src/`:
- `assembleNav` / `navCore` (the scoring fold itself)
- `scoreFarmRun` (via `forcedLiquidationBreakdown`)
- `facade.ts:405`, `state/nav.ts:37`, `engine/public` barrels
- `get_nav_breakdown` (`tools/registry/observability.ts:1619`)
- `get_insolvency_status` (`tools/registry/finance.ts:1873`)
- `forcedWindowDeadline` (`scoring.ts:1988`) computes the raw gap.

**No sale path reads `FORCED_LIQUIDATION_HAIRCUTS`.** `grep -rn
FORCED_LIQUIDATION_HAIRCUTS src` matches only `engine/scoring.ts`. Every live
sale (`sell_spot`, `sell_direct`, `settle_elevator`, `sell_machine`,
`sell_structure`, `sell_land`, `sell_product`, `sell_fish`, `sell_forage`,
auctions, processor delivery) prices from `settledLotPriceCents` or
`realisticResaleValueCents`, not from the haircut table.

## Evidence class

`runtime-probed` (seed 1):
- Whole-state: holding 22,137,700c → forced 17,385,550c (≈0.785× blended).
- Injected 100 bu corn lot, book 50,000c: `sell_spot` realized 45,885c cash.
  The forced-liquidation mark for the same lot would be 0.85 × 50,000 =
  42,500c. The sale realized **3,385c more** than the haircut mark and
  **4,115c less** than book.
- Growing 40 ac stand: 1,800,000c → 1,530,000c forced (0.85×).
- Perennial 40 ac: 8,000,000c → 6,800,000c forced (0.85×).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- **Finding (HIGH, F2):** `FORCED_LIQUIDATION_HAIRCUTS` is a scoring-only mark.
  It is never applied to actual sale proceeds, so the liquidation basis does
  not predict what a forced seller would realize. A real sale is priced by the
  engine market quote (with book-value capping), which is independent of the
  haircut and can sit above or below it.
- **Finding (HIGH, F3):** the forced settlement posting is not applied. See
  [08-settlement-and-evidence.md](08-settlement-and-evidence.md).
