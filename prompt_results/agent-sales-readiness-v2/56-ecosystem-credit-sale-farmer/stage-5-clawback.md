# Stage 5 - Clawback

- Status: **works** as a real cash/standing mutation, but the amount is over-priced and it hits the wrong counterparty.
- Evidence: source-verified; one pure-function probe.

## What works

- `cancel_ecosystem_enrollment` (`src/farmbench/tools/registry/programs.ts`, lines 1715-1836) resolves the program, computes `yearsHeld` from the persisted start (`ecosystemYearsHeld`, `ecosystem-markets.ts` lines 998-1005), calls `cancelEcosystemEnrollmentRecord` (lines 769-788) -> `ecosystemPermanenceClawback` (lines 954-993), then posts a real ledger entry: debit `fines` for the whole clawback, credit `cash` for what cash can cover, credit `accounts_payable` for the rest (programs.ts lines 1770-1799). Cash is updated from the ledger (lines 1800-1807).
- It docks counterparty standing on a size-scaled hit (1-25 points, `standingHit = max(1, min(25, round(clawbackCents/10_000)))`), through `recordProcessorStanding` (`src/farmbench/engine/reputation.ts`, lines 307-337), and returns `buyerStandingBefore`/`buyerStandingAfter` (programs.ts lines 1760-1834).
- `get_ecosystem_markets` previews the liability with `ecosystemPendingClawbackCents` without mutating state (`advanced-systems.ts` lines 327-330; `ecosystem-markets.ts` lines 1008-1019).

## What is broken or missing

1. **The clawback prices 2x the issued credit value even when nothing was ever paid.** `ecosystemPermanenceClawback` computes `paid = ecosystemCreditPaymentCents(program, creditsIssued)` and returns `paid * 2` on a permanence breach (lines 967-975) without consulting `ecosystemCreditsSettled` or the settlement marker. Pure-function probe (`bun -e`, no simulation): a verified record with `settlementQuoteCents = 25,200` and no settlement returns `clawbackCents: 50,400`, `reason: 'permanence_breach'` - the agent is fined twice a payment it never received.
2. **Every in-season cancellation is a permanence breach.** `permanenceYears = min(program.permanence_years, contractYears)` (enrollment, lines 209-225) is at least 1, and `yearsHeld` is 0 through the whole year-0 season (probe: `held = 0` at day 365). There is no non-punitive exit in-season.
3. **Cancelling a non-verified record is a no-op that reports OK.** `cancelEcosystemEnrollmentRecord` keeps the record's status when the clawback status is `verified` (lines 780-785), so an `enrolled` record stays `enrolled`; the tool returns `code: OK` with `cancelled: false` and `clawbackCents: 0` (probe: `cancelEnrolledStatus: 'enrolled'`). Because stacking conflicts treat `enrolled` as active (`ecosystemRecordActive`, lines 314-321) and expiry is unreachable (stage 6), a mis-enrolled record blocks the field for the rest of the season.
4. **Cancelling a record past permanence with no `reversalPct` also does nothing** (`ecosystemPermanenceClawback` returns `status: 'verified', reason: 'none'`, lines 977-980; the record stays verified).
5. **Standing is docked on the processor, not an ecosystem counterparty.** `recordProcessorStanding(next, -standingHit, ...)` (programs.ts lines 1808-1816) moves `COUNTERPARTY.processor`; the ecosystem program/registry has no standing key, and a successful sale never moves standing positively.
6. **The clawback does not reverse the settled income.** It books a new `fines` expense instead of reversing `other_income`/cash from the original settlement (lines 1770-1799), so the original credit stays in income and the penalty is an extra expense. That is defensible as a fine but should be stated, and the returned `reason` does not distinguish settled from unsettled clawbacks.

## Fix

- Price the clawback from cash actually settled (read `ecosystemCreditsSettled`/once key) and cap it at the settled amount; for unpaid records cancel without a fine.
- Add a genuine exit for unverified records: mark `cancelled`, release the field-year stacking slot, no clawback.
- For records past permanence, allow a clean cancel (or a reversal-only path) instead of a silent no-op.
- Introduce an ecosystem/registry counterparty standing key (or reuse the program's buyer) and credit it on a completed sale.
