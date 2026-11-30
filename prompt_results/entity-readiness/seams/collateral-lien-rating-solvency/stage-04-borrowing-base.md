# Stage 4 — Borrowing base

Verifies rating and pledge together size new credit and a downgrade cannot be ignored by a later draw.

| Claim | Evidence | Class |
|---|---|---|
| Headroom from pledged funds | `engine/credit.ts#pledgedCollateralValueCents:738-748` sums `collateral_value:` keys; `#pledgedCollateralHeadroomCents:751-759` applies 60% advance | source-verified |
| Pledge tool reports headroom | `finance-credit.ts:727-757` returns `borrowingHeadroomCents`, `advancePct`, `collateralValueSource: 'asset'` | source-verified |
| Rating sizes new credit | `creditDecision`/`creditRateBps` read `creditRatingFromApplications` (`finance-credit.ts:178-260`) | source-verified |
| Release preserves funds | `release_lien:805-808` writes `funds: state.programsState?.funds ?? {}` unchanged — CLN-02 | source-verified |
| Value sum ignores pledge state | `pledgedCollateralValueCents` has no applications input; a released id still contributes — CLN-03 | source-verified |
| NAV basis | `computeNav` and covenant check use rating-independent asset value (`lat.md/scoring.md`) | source-verified, committed-artifact |

**Trace:** pledge → funds key → headroom → `request_credit` limit. Release removes only the applications marker, so the funds key survives.
**Verdict:** PARTIAL — CLN-02/CLN-03.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **borrowing base**, the current source is fully functional at the source-wiring level: `engine/credit.ts#lenderStandingTermFactor/#emergencyMicroDistressReason`, `engine/lender.ts#lienSaleGuard/#hasWarehouseReceipt`, `engine/reputation.ts#regulatorStandingView`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
