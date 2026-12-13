# Stage 5 - Forced liquidation

Question: trace `FORCED_LIQUIDATION_HAIRCUTS` and `forcedLiquidationNav`; are haircuts applied to real proceeds?

## Evidence chain

- Table: `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1084-1110`): inventory 0.85, machinery 0.75, structures 0.5, land 0.9, livestock/apiary/perennial 0.85, growing 0.85 (`PROVISIONAL_GROWING_CROP_HAIRCUT`), automation 0.6, sensors 0.5, waterRights 0.7, ecosystem credits 0.5, receivables/prepaid/coop/margin/landEnterprise/leaseRent 1, environmentalQuality and certification 0.
- Application: `assembleNav` (`:918-1046`) rounds once per bucket; `forcedLiquidationNav` (`:1271-1277`) and `forcedLiquidationBreakdown` (`:1399-1405`) call the same `navCore` as `computeNav` with the forced table (`:1053-1069`).
- Where the forced mark is actually settled: `scoreFarmRun` selects the forced terminal basis for any non-completed outcome (`:1320-1376`), and `terminalSettlementPayout` (`:1731-1788`) runs the forced liquidation through `insolvencyRecovery` (`src/farmbench/engine/fsa.ts#insolvencyRecovery`) with a recovery waterfall and returns a real `payoutCents`; `src/farmbench/season/attempt.ts#terminalSettlementPosting` posts it only on the forced basis.
- Deferred-sale exposure is separately clawed back: `DEFERRED_SALE_SETTLEMENT_RISK_PCT` 0.2 (`scoring.ts:1612`) and `deferredSaleClawbackCents`.

## What works

The haircuts are applied in one fold to the same raw sums as the holding mark, and the forced basis is not a display number: it drives the terminal payout and the bankruptcy outcome. The holding/forced split cannot drift because there is one `navCore`.

## What is broken or missing

- **Haircuts are policy marks on book values, not what outlets realize.** Machinery is the clearest: NAV holds `resaleValueCents`, while the as-of sale quote is `realisticResaleValueCents` with hours/age depreciation and the used-sale haircut; `lat.md/scoring.md` itself reports a 12,670,000-cent gap on the opening fleet (`nav-probe`). Inventory is the same shape: forced NAV is 0.85 × lot book value, but spot pays `min(book, grade-adjusted quote)` (`market-sale-paths.ts:474-710`), which can be far below 0.85 × book. Receivables are at par (1.0) even though a buyer default haircuts them (`marketing-contracts.ts:867-877`) and deferred exposure has a 0.2 clawback.
- The forced basis assumes every bucket is liquidatable at its haircut; there is no capacity, buyer or time limit in the model (the terminal settlement window is separately checked by `terminalNavAssessment`).
- `environmentalQuality` positive value is excluded from the forced basis (0 haircut), which is correct for unsaleable book marks, but negative write-downs are retained - conservative and asymmetric by design.

## Agent impact

An agent optimizing for the bankrupt/forced outcome is scored on an optimistic liquidation mark for machinery, inventory and receivables; it can overestimate what bankruptcy pays.

## Fix

- Price the forced machinery bucket from `realisticResaleValueCents` (or reconcile the two and document the delta per asset).
- Floor inventory lots at the engine quote used by `settledLotPriceCents`, or use `min(book, quote)` before the haircut.
- Apply the published buyer-default haircut to receivables in the forced basis (or the deferred clawback consistently).

