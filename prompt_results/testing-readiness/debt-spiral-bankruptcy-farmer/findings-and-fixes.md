# Findings and fixes

Counts after enhancement: Critical 0, High 0, Medium 2, Low 1 (original: Critical 0, High 0, Medium 1, Low 1; NEW-01 added).

## DB-1 (Medium): Insolvency-day counter uses holding NAV, not the forced basis

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/finance/lending-night.ts:193-204` (`insolventDays = computeNav(next).total < 0 ? ... : 0`); `src/farmbench/engine/scoring.ts#bankruptcyReason:1523`; `lat.md/glossary.md:21`
- **Why**: The glossary states forced liquidation is the authority for insolvency and NAV comparisons, and terminal scoring selects the forced basis once bankrupt. The Night counter uses the holding mark, so a farm whose forced-liquidation NAV is negative but holding NAV is positive never reaches `insolventDays >= 3`. The insolvent farm can continue indefinitely, which the prompt explicitly asks to report.
- **Exact fix**: In `covenantsNight`, compute the counter from the same basis the terminal gate uses, e.g. `forcedLiquidationBreakdown(next).total < 0` (or `navFor(next, 'forced').cents < 0`), and keep `computeNav` only for spread/borrowing-base inputs that are documented as holding. Add a test where holding NAV > 0 and forced NAV < 0 and assert `insolventDays` increments.
- **Positive regression scenario**: build a state with a large deferred-sale clawback/accrued liability so forced NAV is negative while holding NAV is positive; run three Nights; assert `bankruptcyReason` becomes `insolvent`.
- **Negative regression scenario**: a state with positive forced NAV after a repayment; assert `insolventDays` resets to 0 and the run stays non-terminal.
- **Re-verified**: `finance/lending-night.ts:193-194` (holding `computeNav`), `scoring.ts:1523` (`insolventDays >= 3`), `glossary.md:21` (source-verified).
- **Scope note (same basis question, second site)**: the holding NAV computed at `lending-night.ts:178` is also the `navCents` input to `checkLenderCovenants` (`lender.ts:972-979`), which computes `max_debt_to_nav` from it (`lender.ts:477-489`). Under the glossary's "authority used for insolvency and NAV comparisons" reading, the covenant test has the same basis mismatch. Decide both sites together so the counter and the covenant do not diverge; changing the covenant input may move calibrated breach behaviour and needs a golden-hash review.

## DB-2 (Low): Payable wall drops past-due premiums and term loans

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/finance/obligations-night.ts:79-83,138-152`
- **Why**: `push` rejects any item whose ordinal is before `start`, and insurance premiums are `continue`d once the due day has passed. Overdue term loans and premiums therefore vanish from `get_upcoming_obligations`/`Observation.cashFlow` exactly when they most matter, instead of being shown as overdue.
- **Exact fix**: Allow already-due unpaid items by clamping the ordinal to `start` (or by pushing with `overdue: true` when `ordinal < start`), and remove the `clock.day > premiumDueDay` skip in favour of an overdue flag. Keep the horizon bound for future items.
- **Positive regression scenario**: set a term loan due yesterday and an unpaid premium due yesterday; assert both appear with `overdue: true` and their amounts.
- **Negative regression scenario**: a paid premium and a fully repaid loan do not appear; a future item beyond the horizon does not appear.
- **Re-verified**: `finance/obligations-night.ts:79-83` (ordinal window drops past-due items), `:138-150` (term-loan overdue flag computed then dropped), `:151-152` (premium skip), `:240-251` (mandatory-failure item has the same fate) (source-verified).

## New findings (enhancement pass)

### NEW-01 (Medium) Emergency micro-credit gate is inverted against its documented contract

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` (137-160); `src/farmbench/tools/registry/finance.ts#request_emergency_micro` (468-558, gate at 508-519).
- **Why**: the doc comment says the draw is a last resort and "a farm with healthy cash, no arrears and no default cannot manufacture a distress loan". The function returns a non-null reason in exactly those distress states (`NEGATIVE_CASH`, `LOAN_DEFAULT`, `MANDATORY_PAYMENT_FAILURE`, `INSOLVENT`, `AT_CREDIT_LIMIT`), and the handler rejects when the reason is non-null (`finance.ts:508-519`). As written the emergency loan is unavailable to a farm with negative cash - the case it exists for - and available to a healthy farm. Either the predicate should gate on `reason === null` (eligible only when distressed) or the doc/name is wrong; they cannot both be right.
- **Exact fix**: decide the intent, then align. For "last resort", reject when `emergencyMicroDistressReason(state) === null` with a `NOT_ELIGIBLE` reason such as `NOT_IN_DISTRESS`, and surface the non-null reason as the eligibility justification. Keep the per-draw $5,000 cap and 10-day due date unchanged.
- **Positive regression scenario**: a farm with negative cash can draw once (capped at 500,000c, one `EMERG-MICRO-` loan due in 10 days); a healthy farm is rejected.
- **Negative regression scenario**: defaulted/insolvent farms keep whatever terminal denials are intended, and repeated draws still create separate loans with the 8% period charge accrued once per 10 days.

## Guarded, not reported as findings

- Credit fallback and prerequisite gates (`credit.ts:259-358`).
- Covenant fee/cure/step-up and lien guard (`lender.ts:972-1069`, `815`).
- Micro-loan cap and interest (`credit.ts:94,361-380`); the per-draw cap and period charge are sound, but the distress gate in front of them is NEW-01.
- Single terminal authority and forced-basis scoring (`scoring.ts:1516-1534`).
- Liquidation priority and debt discharge (`fsa.ts:214-288`).

## Enhancement pass summary

| Item | Disposition |
| --- | --- |
| DB-1 insolvency counter uses holding NAV | Confirmed (`lending-night.ts:193-194`, `scoring.ts:1523`, `glossary.md:21`); scope extended to the covenant NAV input (`lending-night.ts:178`, `lender.ts:477-489,972-979`) |
| DB-2 payable wall drops past-due items | Confirmed (`obligations-night.ts:79-83,138-152,240-251`) |
| NEW-01 emergency micro gate inverted | New (Medium) |

Confirmed 2, corrected 0 (DB-1 scope extended in place), invalidated 0, superseded 0,
needs-runtime 0, new 1. Overall verdict unchanged: **Partially functional**. Runtime not
re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-EM-01` - Distress gate un-inverted for emergency micro-credit. Source: `tools/registry/finance.ts; engine/credit.ts`. Test: `tests/unit/tools/enh-finance-integrity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
