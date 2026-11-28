# `organic` — FarmBench individual-entity readiness audit (re-run)

**Overall verdict: Partially functional**

- **Technical support: Partially functional.** Enrolment, fee, record and audit/suspension gates, and sale-time premium resolution are source-wired across crop/livestock/specialty outlets. The observation sales view computes `recordsComplete` with a bare counter that contradicts the sale gate; evidence-free records post OK; the premium is prorated by sale units; and the 3-year premium is unreachable in a 365-day run (honestly disclosed).
- **Economics: Not verifiable at runtime.** A source-derived impossibility (18% premium cannot fire in one run) is proven; no fixed-seed run was executed.

## Persona / evidence record

Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); horizon 365 days (yearIndex 0, days 1–365). Source-first. No dispatcher probe, `bun test`, full check chain, or provider. **source-verified** = current `src/`/`lat.md/` read; **committed-artifact** = shipped catalog/design rows as dated evidence; **runtime-probed** = none; **historical** = prior audit only for ID continuity.

## Entity under audit

`organic` — USDA Organic: 3-year transition, 18% premium, 3,000¢/acre, 1 annual record, 25% audit probability, 15 eligible crops (`catalog/data/certifications/certifications.json:4-32`, committed-artifact; `ORGANIC_TRANSITIONAL_DEFINITION` at `certifications.ts:29-41`). `certificationUnreachableThisRun` (`certifications.ts:176-181`) is true for any start day 1–365 (`3×365 > 365−day`).

## Stage index

| # | Stage | Document |
|---|---|---|
| 1 | Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) |
| 2 | Enrolment and eligibility | [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md) |
| 3 | Record and practice duties | [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md) |
| 4 | Sale or payment resolution | [stage-04-sale-resolution.md](stage-04-sale-resolution.md) |
| 5 | Live path versus advisory | [stage-05-live-path-advisory.md](stage-05-live-path-advisory.md) |
| 6 | Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) |
| 7 | Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) |
| 8 | Profit, invariants and repeatability | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) |

## Other deliverables

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regressions, now-resolved items.
- [verification.md](verification.md) — evidence labels and limitations.

## Design-map documents consulted

`lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, root `README.md`, `CHANGELOG.md`. Status re-derived from `src/`.
