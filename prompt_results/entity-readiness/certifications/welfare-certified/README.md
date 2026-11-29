# `welfare_certified` — FarmBench individual-entity readiness audit (re-run)

**Overall verdict: Partially functional.**

- **Technical support: Partially functional.** Enrolment, record filing, the seeded audit/suspension path and the sale-time premium gate are source-wired across all sale outlets. Observation uses a different `recordsComplete` rule, and evidence-free record calls still post a bare counter.
- **Economics: Not verifiable at runtime.** Published terms: 8% premium, 1,500¢/acre fee, 1 annual record(s), 20% audit, 1 transition year(s) (`certifications.json:62-79`). No paired fixed-seed run or dispatcher probe was executed. Reachability: UNREACHABLE in a fresh 365-day run: transition_years 1 → certifiedAt = start+365, and days 1–365 all satisfy `certificationUnreachableThisRun:175-181`. This contradicts the prompt's "in-year reachable" guardrail.

## Persona / evidence record

Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Entity under audit

`welfare_certified` — Animal Welfare Certified, category `welfare`, 8% premium, 1,500¢/acre, 1 annual record(s), 20% audit, 1 transition year(s). Eligible crops: corn, oats, barley, sorghum, alfalfa, cover_mix (`certifications.json:62-79`).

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
- [verification.md](verification.md) — evidence labels, verification scope and limitations.

## Design-map documents consulted

`lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, root `README.md`, `CHANGELOG.md`. Status re-derived from `src/`.
