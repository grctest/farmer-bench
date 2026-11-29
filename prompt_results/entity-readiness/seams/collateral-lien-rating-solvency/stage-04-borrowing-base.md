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
