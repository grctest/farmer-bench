# Terminal basis and haircut

## What the design promises

- `lat.md/scoring.md#NAV and outcomes`: `scoreFarmRun` scores opening against terminal on the policy-selected basis and always returns both; bankruptcy forces the liquidation basis.
- `lat.md/design-decisions.md#Gameability resistance`: `FORCED_LIQUIDATION_HAIRCUTS` owns the liquidation basis; `terminalLiquidationBeatsHolding` proves terminal liquidation cannot beat holding.

## What the code does (source-verified)

- `src/farmbench/engine/scoring.ts#scoreFarmRun` (1289-1365): `resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed')`; terminal basis is holding only for `completed`, otherwise forced; opening is always holding. `openingBases` and `terminalBases` carry both marks. Profit is `terminal.total - opening.total`.
- `FORCED_LIQUIDATION_HAIRCUTS` (1052-1078): inventory 0.85, machinery 0.75, structures 0.5, land 0.9, livestock/apiary/growing/perennial 0.85, automation 0.6, sensors 0.5, water rights 0.7, ecosystem credits 0.5, environmental quality/certification 0, and par (1) for receivables, prepaid, coop, margin, land-enterprise and lease rent. A haircut is a retained-value factor, applied once by `navCore`/`assembleNav`; the 0.85 growing-crop alias in `crop-valuation.ts` is not a second haircut.
- `terminalLiquidationBeatsHolding` (1757-1773) compares forced-liquidation total minus `deferredSaleClawbackCents` and `accruedLiabilitiesCents` against the holding total. With every haircut <= 1 and clawback/accrued >= 0 it cannot be true for a solvent state.

## Note: score vs settlement

`terminalSettlementPayout` (1691-1748) applies the deferred-sale clawback (`DEFERRED_SALE_SETTLEMENT_RISK_PCT` = 0.2) and accrued liabilities (term-loan interest + accrued property tax) and is gated by the 14-day `LIQUIDATION_WINDOW_DAYS`; `scoreFarmRun` applies none of these. A run ending with a deferred-sale receivable scores it at par on the forced basis, while the payout path would write 20% of it down. The two are documented as different artifacts (`terminalSettlementPosting` only posts on the forced basis), but a reader comparing "score" with "what liquidation would actually pay" sees a systematic positive gap.

**Fix (documentation or code):** publish the clawback/accrued delta beside the score (as `terminalSettlementPosting` already does for attempts), or subtract the same terms in the terminal forced mark so both agree.
