# 57 - The custom-hire farmer

Lens: ancillary service margin, phase caps, late liability, standing hits and offer gates for the
custom-hire sales path, traced end-to-end through the public tool surface.

## Verdict

**Partially functional -> Partially functional (unchanged after re-verification).**

- Technical support: **partial**. The tools are registered once, reachable by phase, and the
  settlement does post real cash and ledger entries with cumulative phase/season caps. But the
  "published offer" is authored by the same caller, the harvest-work evidence is not consumed, and
  the late/standing helpers are driven by caller labels rather than persisted truth.
- Economic result: **not trustworthy**. One completed harvest order can be re-cashed once per day
  against a self-authored offer until the season cap (4,000,000 cents) is exhausted. Late liability
  and neighbour standing can be avoided by omitting `daysLate`/`completed`.

### Enhancement pass

Counts: **10 confirmed / 1 corrected / 0 invalidated / 1 new** (11 original findings re-derived
from current source; no runtime probe). F57-04 was corrected: the record path's standing hit is
written to the caller-chosen `clientId`, not the canonical `COUNTERPARTY.contractor`, so it need not
reach the score that prices the next job. NEW-01 extends the caller-label defect to
`accept_custom_job`, which ignores the offer's persisted `deadlineDay`. F57-05's mechanism was
re-confirmed at its original lines and the season accumulator was found to store net rather than
gross revenue. See [[findings-and-fixes.md]] and [[verification.md]].

## Evidence basis

Fixed seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon.
No dispatcher probe was authorized, so runtime behaviour is **not re-probed**; every claim is
source-verified with `file:line`, or derived by source arithmetic. See [[verification.md]].

## Files

- [[stage-01-orientation.md]] - observation surface for offers, licence, rate, caps.
- [[stage-02-offer-gate.md]] - `post_custom_offer` and the settlement offer gate.
- [[stage-03-margin.md]] - `customWorkMarginCents` basis.
- [[stage-04-phase-caps.md]] - `cappedAncillaryIncomeCents` at settlement.
- [[stage-05-late-liability.md]] - `customWorkLateLiabilityCents`.
- [[stage-06-standing.md]] - `customWorkStandingHit` and `ancillaryDominanceGuard`.
- [[stage-07-settlement-ticket.md]] - `record_ancillary_income` argument authority.
- [[stage-08-settlement-evidence.md]] - 365-day value landing.
- [[findings-and-fixes.md]] - severity-ranked findings with fixes and regression scenarios.
- [[verification.md]] - what was verified, what could not be, queries, evidence summary.

## Design docs read

`lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, `lat.md/machinery-labor.md`,
`lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/scheduler.md`,
`lat.md/tool-catalog.md`, and root `README.md` (all non-test docs directly under `lat.md/` were in
scope; the file set was searched for ancillary/custom-work/standing terms).
