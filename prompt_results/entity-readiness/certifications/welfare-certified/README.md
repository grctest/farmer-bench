# `welfare_certified` — FarmBench individual-entity readiness audit

**Overall verdict: Not functional**

- Technical support: Partially functional gates, but the advertised in-year premium and welfare-reputation consequence are dead; overall Not functional for the stated entity contract.
- Economics: Not viable in 365 days: 60,000¢ confirmed fee, zero in-year premium; no fixed-seed run executed.

## Persona / evidence record

Fixed seed `seed-1` (auditor-chosen, recorded only; no dispatcher probe was run), ruleset `standard`, opening scenario = shipped opening state (40-acre `home_place_40` start lease, catalog loaded via the real bundle), horizon = 365 days (yearIndex 0, days 1-365). Every material claim below is labelled by evidence class.

**source-verified** = direct read of current `src/` or `lat.md/`; **committed-artifact** = shipped catalog/design doc read as dated evidence; **runtime-probed** = NOT claimed anywhere in this pack (no dispatcher, `bun test`, provider, or full check chain was run); **historical** = prior audit/report only, used at most for finding-ID continuity.

## Entity under audit

`welfare_certified` — Animal Welfare Certified, transition_years 1, audit 20%, premium 8%, fee 1,500¢/acre, annual_record_requirement 1, crop_ids corn/oats/barley/sorghum/alfalfa/cover_mix (certifications.json:63-74)

Reachability / reach: NOT in-year reachable under the 365-day horizon: at day 1, 1*365 = 365 > 364, so `certificationUnreachableThisRun` is true (certifications.ts:176-181) and `apply_certification` returns CONFIRM_REQUIRED (certification.ts:122-142). `createCertificationApplication` places `certifiedAt` at yearIndex 1 (certifications.ts:712-728), so the status stays `applying` for the whole run. The prompt's scope guardrail ('in-year reachable') is contradicted by the catalog.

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
