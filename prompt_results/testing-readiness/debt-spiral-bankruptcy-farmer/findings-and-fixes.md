# Findings and fixes

Counts: Critical 0, High 0, Medium 1, Low 1.

## DB-1 (Medium): Insolvency-day counter uses holding NAV, not the forced basis

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/finance/lending-night.ts:193-204` (`insolventDays = computeNav(next).total < 0 ? ... : 0`); `src/farmbench/engine/scoring.ts#bankruptcyReason:1523`; `lat.md/glossary.md:21`
- **Why**: The glossary states forced liquidation is the authority for insolvency and NAV comparisons, and terminal scoring selects the forced basis once bankrupt. The Night counter uses the holding mark, so a farm whose forced-liquidation NAV is negative but holding NAV is positive never reaches `insolventDays >= 3`. The insolvent farm can continue indefinitely, which the prompt explicitly asks to report.
- **Exact fix**: In `covenantsNight`, compute the counter from the same basis the terminal gate uses, e.g. `forcedLiquidationBreakdown(next).total < 0` (or `navFor(next, 'forced').cents < 0`), and keep `computeNav` only for spread/borrowing-base inputs that are documented as holding. Add a test where holding NAV > 0 and forced NAV < 0 and assert `insolventDays` increments.
- **Positive regression scenario**: build a state with a large deferred-sale clawback/accrued liability so forced NAV is negative while holding NAV is positive; run three Nights; assert `bankruptcyReason` becomes `insolvent`.
- **Negative regression scenario**: a state with positive forced NAV after a repayment; assert `insolventDays` resets to 0 and the run stays non-terminal.

## DB-2 (Low): Payable wall drops past-due premiums and term loans

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/finance/obligations-night.ts:79-83,138-152`
- **Why**: `push` rejects any item whose ordinal is before `start`, and insurance premiums are `continue`d once the due day has passed. Overdue term loans and premiums therefore vanish from `get_upcoming_obligations`/`Observation.cashFlow` exactly when they most matter, instead of being shown as overdue.
- **Exact fix**: Allow already-due unpaid items by clamping the ordinal to `start` (or by pushing with `overdue: true` when `ordinal < start`), and remove the `clock.day > premiumDueDay` skip in favour of an overdue flag. Keep the horizon bound for future items.
- **Positive regression scenario**: set a term loan due yesterday and an unpaid premium due yesterday; assert both appear with `overdue: true` and their amounts.
- **Negative regression scenario**: a paid premium and a fully repaid loan do not appear; a future item beyond the horizon does not appear.

## Guarded, not reported as findings

- Credit fallback and prerequisite gates (`credit.ts:259-358`).
- Covenant fee/cure/step-up and lien guard (`lender.ts:972-1069`, `815`).
- Micro-loan cap and interest (`credit.ts:94,361-380`).
- Single terminal authority and forced-basis scoring (`scoring.ts:1516-1534`).
- Liquidation priority and debt discharge (`fsa.ts:214-288`).
