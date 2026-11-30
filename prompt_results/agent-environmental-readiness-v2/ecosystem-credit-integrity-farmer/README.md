# ecosystem-credit-integrity-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Acre-year accrual, practice-gated enrollment, year-linked verification/payment, live permanence clawback and expiry callers, and NAV inclusion are all live in current source; clawback/expiry wiring stays resolved. Five gaps remain (1 Medium, 4 Low): the counterfactual is a traceability proxy, two enrollment paths are easily confused, a free-text note marker guards NAV settlement, the verification contract-year base can diverge from the season horizon, and rejection does not surface accepted action labels.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: ecosystem credit integrity

## Design docs read first

`lat.md/marketing-channels.md` — Ecosystem credit channels and enrollment. `lat.md/environmental-systems.md` — Stewardship practices that generate credits. `lat.md/community-welfare.md` — Standing and credit-adjacent outcomes. `lat.md/validity.md` — What the simulation actually validates and settles. `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — ecosystem and land tool groups, schema fallbacks. root `README.md`.

## Key source symbols (source-verified)

- ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR (:33), #ecosystemCreditUnits (:118), #ecosystemCreditPaymentCents (:704)
- ecosystem-markets.ts#verifyEcosystemCredits (:344), #verifyEcosystemCreditsForYear (:397), #ecosystemPermanenceClawback (:727), #expireEcosystemRecords (:581), #ecosystemNavCents (:715)
- land-enterprises.ts#enrollLandEnterprise (:147)
- certifications.ts#certificationHabitatWorkRecorded (:331), #certificationLowDriftTicketRecorded (:305); reputation.ts#regulatorStandingView (:434)

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Enrollment](stage-2-enrollment.md) · 3. [Accrual](stage-3-accrual.md) · 4. [Verification](stage-4-verification.md) · 5. [Permanence And Expiry](stage-5-permanence-and-expiry.md) · 6. [Nav](stage-6-nav.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 5 (1 Medium, 4 Low); 1 resolved since the prior audit

1. **Medium** — Counterfactual uses a traceability proxy seam.
2. **Low** — Two easily confused enrollment paths.
3. **Low** — Free-text note marker guards NAV.
4. **Low** — Verification contract-year base can diverge from season horizon.
5. **Low** — Accepted action labels not surfaced on rejection.
- **Resolved:** Uncalled permanence clawback / expiry helpers.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
