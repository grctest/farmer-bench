# Findings and fixes - lender covenant collateral

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## LEND-01 - High - Unconsented operating-line draw writes a permanent breach marker

- **Evidence (SV):** `src/farmbench/tools/registry/finance.ts:459`: when consent is not granted the borrow still succeeds (`code: 'OK'`) but the state is wrapped with `withCovenantMarker(borrowed, COVENANT_NEW_DEBT_MARKER)`. `src/farmbench/engine/credit.ts#withCovenantMarker` (lines 1068-1083) appends the marker and returns unchanged if present - it never removes it. `src/farmbench/engine/lender.ts:1031` reads `newDebtWithoutConsent: applications.includes('new_debt_without_consent')` on every covenant evaluation, including later years.
- **Impact:** one draw before consent permanently breaches the `no_new_debt` covenant; repaying the loan or later obtaining consent does not clear it. This is a durable economic penalty from a one-time action and is not recoverable.
- **Fix:** key the marker to the loan id and clear it when the loan is repaid or consent is recorded (e.g., `clearCovenantMarker(state, markerForLoan(loanId))` in `repayOperatingLine` and in the consent branch), and disclose the breach in the draw result.
- **Positive regression:** draw without consent, repay, then request consent; the next covenant check shows no `new_debt_without_consent` breach.
- **Negative regression:** an outstanding unconsented draw still breaches, and the marker is not duplicated on a second draw.

## F43-02 - Low - What-if surface differs between lender and credit status

- **Evidence (SV):** `get_lender_status` (`finance.ts:1492-1580`) accepts `receivablesCents`, `inventoryCents`, `haircutPct`, `debtCents`, `ebitdaCents`, `maxRatio`, `guaranteePct`; `get_credit_status` (`finance.ts:1254`) has its own shape. Prompt 34 `V34-02`.
- **Impact:** an agent cannot pass one hypothetical to both readers.
- **Fix:** one shared `LenderWhatIf` type and schema for both.
- **Positive regression:** the same hypothetical yields consistent breach/base results.
- **Negative regression:** non-what-if calls echo the keys as ignored.

## F43-03 - Low - Pledged stored lot keeps inventory NAV but only raises line headroom at 60%

- **Evidence (SV):** prompt/`lat.md/finance.md#Lender covenants and collateral`: pledge leaves inventory NAV unchanged (delta 0) and collateral value raises operating-line headroom at the advance rate; `src/farmbench/engine/credit.ts#pledgedCollateralValueCents` skips released ids.
- **Impact:** an agent may expect a NAV gain from pledging and see none.
- **Fix:** state in the pledge result that the effect is headroom only, with the exact advance rate.
- **Positive regression:** the result reports `headroomCents` and `navDeltaCents: 0`.
- **Negative regression:** releasing the lien restores headroom to the prior value.
