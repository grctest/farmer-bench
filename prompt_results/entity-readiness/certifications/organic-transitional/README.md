# `organic_transitional` — FarmBench individual-entity readiness audit

**Overall verdict: Partially functional**

- Technical support: Partially functional: all gates live and reachable; observation drift (CER-01/CER-05) and the shadowed engine definition (CER-06) remain.
- Economics: Conditionally viable: 60,000¢ fee on 40 acres plus 2 records against a 9% prorated premium; no fixed-seed reconciliation was run.

## Persona / evidence record

Fixed seed `seed-1` (auditor-chosen, recorded only; no dispatcher probe was run), ruleset `standard`, opening scenario = shipped opening state (40-acre `home_place_40` start lease, catalog loaded via the real bundle), horizon = 365 days (yearIndex 0, days 1-365). Every material claim below is labelled by evidence class.

**source-verified** = direct read of current `src/` or `lat.md/`; **committed-artifact** = shipped catalog/design doc read as dated evidence; **runtime-probed** = NOT claimed anywhere in this pack (no dispatcher, `bun test`, provider, or full check chain was run); **historical** = prior audit/report only, used at most for finding-ID continuity.

## Entity under audit

`organic_transitional` — Transitional Organic, transition_years 0, audit 35%, premium 9%, fee 1,500¢/acre, annual_record_requirement 2 (certifications.json:34-61; engine twin ORGANIC_TRANSITIONAL_DEFINITION at certifications.ts:29-41 is shadowed — CER-06)

Reachability / reach: REACHABLE in-year: 0*365 = 0 is never > 365-day (certifications.ts:176-181); `createCertificationApplication` sets status `certified` and `certifiedAt` at enrolment (certifications.ts:718-721). It is the only organic-category id reachable in one run; `organic` (3y) is not.

## Stage index

| # | Stage | Document |
|---|---|---|
| 1 | Identity and profile | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) |
| 2 | Release action and cost / Enrolment and eligibility | [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md) |
| 3 | Suppression math and the live seam / Record and practice duties | [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md) |
| 4 | Pest interaction / Sale or payment resolution | [stage-04-sale-resolution.md](stage-04-sale-resolution.md) |
| 5 | Expiry and repeatability / Live path versus advisory | [stage-05-live-path-advisory.md](stage-05-live-path-advisory.md) |
| 6 | Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) |
| 7 | Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) |
| 8 | Profit, invariants and repeatability | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) |

## Other deliverables

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact-symbol fixes, positive/negative regressions.
- [verification.md](verification.md) — what was and was not verified, evidence labels, and limitations.

## Design-map documents consulted

`lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/entity-readiness-implementation.md`, `lat.md/navigation.md`, root `README.md`, `CHANGELOG.md`. These were read as implementation maps; status was re-derived from `src/` by direct read.
