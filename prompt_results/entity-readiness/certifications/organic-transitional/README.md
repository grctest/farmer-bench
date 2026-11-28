# `organic_transitional` — FarmBench individual-entity readiness audit (re-run)

**Overall verdict: Partially functional**

- **Technical support: Partially functional.** The one-season, record-heavy organic entry point is reachable and its 9% premium is sale-enforced; however observation misreports record completion with a bare counter, evidence-free records return OK, and the premium is prorated by sale units.
- **Economics: Not verifiable at runtime.** Fee `1,500¢×acres`, 9% premium (prorated), 2 records/year, 35% audit. No paired fixed-seed run executed.

## Persona / evidence record

Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); horizon 365 days. Source-first; no dispatcher probe, `bun test`, full check chain, or provider. **source-verified** = current `src/`/`lat.md/` read; **committed-artifact** = shipped catalog/design rows as dated evidence; **runtime-probed** = none; **historical** = prior audit for ID continuity.

## Entity under audit

`organic_transitional` — Transitional Organic: 0 transition years, 9% premium, 1,500¢/acre, 2 annual records, 35% audit (`catalog/data/certifications/certifications.json:34-61`, committed-artifact; `certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION:29-41`). `certificationUnreachableThisRun` false at day 1 (`0 > 365−day` is false); `createCertificationApplication` sets `status:'certified'` and `certifiedAt = clock` when transition days are 0 (`:718-722`).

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
