# Accountant — FarmBench entity audit (re-run 2026-11-28)

Entity: the single paid `accountant` specialist. This re-audit re-derived every claim from current `src/` and `lat.md/`; the 2026-11-27 deliverables were replaced, not edited.

Verdict: **Partially functional** — technical support **Partially functional**, economic viability **Not verifiable**.

Identity: `accountant` is a first-class `SPECIALISTS` entry routed from the `finance` topic.

Persona adopted (not probed): fixed seed `farmbench` (handler fallback), ruleset `standard`, shipped opening farm with the relevant herd/cash seam, horizon 365 days / 1,460 ticks / four phases. No dispatcher probe or model provider was run; runtime success is never claimed.

Re-verification outcome: no prior High-severity gap is **now-fixed** since the prior audit; cross-cutting S-01..S-04 remain open. No new specialist-specific source defect was introduced by this re-run.

## Findings summary

| Severity | Open | Now-fixed |
|---|---|---|
| Medium | 4 | 0 |
| Low | 1 | 0 |

Note: VET-05 was **High** and is now-fixed; it is not counted as open. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index (§3)

| Stage | Document | Stage verdict | Findings |
|---|---|---|---|
| 1 Identity, specialist ID and discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional | S-01 |
| 2 What it actually does versus what it only records | [stage-02-real-vs-recorded.md](stage-02-real-vs-recorded.md) | Partially functional | S-03, ACC-05 |
| 3 Best and worst time to hire: lag windows | [stage-03-lag-windows.md](stage-03-lag-windows.md) | Partially functional | S-03 |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partially functional | S-01, S-04 |
| 5 Pricing, rate curves and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Partially functional | S-02, S-04 |
| 6 Quality of service and enabling-tool gates | [stage-06-enabling-gates.md](stage-06-enabling-gates.md) | Partially functional | ACC-05 |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partially functional | S-02, S-04 |
| 8 Interaction with fields, herds, machines and staff | [stage-08-cross-domain.md](stage-08-cross-domain.md) | Partially functional | ACC-05 |
| 9 Settlement and ledger/NAV | [stage-09-settlement-nav.md](stage-09-settlement-nav.md) | Partially functional | S-03, S-04 |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Partially functional | S-02, S-04 |
| 11 Observation and the next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional | S-03, ACC-05 |
| 12 Profit and repeatability verdict | [profit-repeatability-verdict.md](profit-repeatability-verdict.md) | Partially functional | ACC-05 |
| 13 Profit, invariants and repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Not verifiable (economic); source-only technical | S-02, S-03, S-04 |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked, re-verified findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — evidence labels, probe status and what remains unproved.

## Headline source facts

- `SPECIALISTS.accountant`: 20,000¢, 5-day lag, 0.88 accuracy, 0.02 bias, no conflict, `finance` topic (`consultation.ts:55-62`); `advanceConsultationNight` writes a quality-graded `cash_flow_projection` artifact consumed by `file_lender_package` (`:566-619`; `finance-credit.ts:505-613`). — **source-verified**.
- Fee is fixed in `SPECIALISTS` and posted once to `professional_fees`/`cash` (`consultation.ts:441-464`) — **source-verified**.
- Advice is advisory; real state change requires a distinct action — **source-verified**.
- Cross-cutting gaps S-01..S-04 are unchanged in current source — **source-verified**.
