# `welfare_certified` — FarmBench individual-entity readiness audit (re-run)

**Overall verdict: Partially functional**

- **Technical support: Partially functional.** Enrolment is gated on herd welfare, and sale-time premium/audit wiring is live. But the 8% premium is unreachable in a fresh 365-day run (1-year transition), `recordWelfareReputation` has no callers so welfare records never move processor standing, observation misreports record completion, and evidence-free records post OK.
- **Economics: Not verifiable at runtime.** A source-derived impossibility (8% premium cannot fire inside the horizon) is proven; no fixed-seed run executed.

## Persona / evidence record

Seed `seed-1` recorded only; ruleset `standard`; shipped opening state (40-acre `home_place_40`); 365-day horizon. Source-first; no dispatcher probe, `bun test`, full check chain, or provider. **source-verified** = current `src/`/`lat.md/` read; **committed-artifact** = shipped catalog/design rows as dated evidence; **runtime-probed** = none; **historical** = prior audit for ID continuity.

## Entity under audit

`welfare_certified` — Animal Welfare Certified: 1 transition year, 8% premium, 1,500¢/acre, 1 annual record, 20% audit, eligible crops `corn,oats,barley,sorghum,alfalfa,cover_mix` (`catalog/data/certifications/certifications.json:62-74`, committed-artifact). `certificationUnreachableThisRun`: `1×365 > 365−day` is true for every day 1–365, so the certified-at boundary (`startedAt + 365`) always exceeds the horizon (source-verified arithmetic). The prompt's "in-year reachable" premise is not met by current source.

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
