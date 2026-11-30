# Veterinarian — FarmBench entity audit (re-run 2026-11-28)

Entity: the single paid `vet` specialist. Every claim was re-derived from current `src/` and `lat.md/`; this folder fully replaces the prior deliverables.

Verdict: **Partially functional** — technical support Partially functional, economic viability Not verifiable.

Identity: `vet` is a first-class `SPECIALISTS` entry routed from the `health` topic.

**Audit persona (recorded once, used for every stage).** Fixed seed `farmbench` (handler fallback; no dispatcher or model run was made); ruleset `standard`; shipped opening farm with the relevant herd/cash seam; horizon 365 days / 1,460 ticks / four phases. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report), **runtime-probed** (none — no probe was authorized), **historical** (superseded). No `bun test`, check chain or live provider was run.

Re-verification outcome: S-02 is NOW-FIXED; VET-05 is NOW-FIXED; VET-06 is NOW-FIXED. Cross-cutting S-01, S-03 and S-04 remain open.

## Findings summary

| Severity | Open | Now-fixed |
|---|---|---|
| Medium | 3 | 2 |
| High | 0 | 1 |

## Stage index (section 3)

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity, specialist ID and discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional |
| 2 What it actually does versus what it only records | [stage-02-real-vs-recorded.md](stage-02-real-vs-recorded.md) | Partially functional |
| 3 Best and worst time to hire: lag windows and escalation | [stage-03-lag-windows.md](stage-03-lag-windows.md) | Partially functional |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partially functional |
| 5 Pricing, rate curves and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Partially functional |
| 6 Quality of service and enabling-tool gates | [stage-06-enabling-gates.md](stage-06-enabling-gates.md) | Partially functional |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partially functional |
| 8 Interaction with fields, herds, machines and staff | [stage-08-cross-domain.md](stage-08-cross-domain.md) | Partially functional |
| 9 Settlement and ledger/NAV | [stage-09-settlement-nav.md](stage-09-settlement-nav.md) | Partially functional |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Partially functional |
| 11 Observation and the next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional |
| 12 Preventive, diagnostic and reproductive economics | [preventive-economics.md](preventive-economics.md) | Partially functional |
| 13 Profit, invariants and repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Not verifiable (economic); source-only technical |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked, re-verified findings with exact fixes and regressions.
- [verification.md](verification.md) — evidence labels, probe status and what remains unproved.

## Headline source facts

- `SPECIALISTS.vet`: 25,000c consult / 8,000c call_vet — **source-verified**.
- Fee is fixed in SPECIALISTS and posted once to professional_fees/cash (consultation.ts:441-464) — **source-verified**.
- Advice is advisory; real state change requires a distinct action — **source-verified**.
