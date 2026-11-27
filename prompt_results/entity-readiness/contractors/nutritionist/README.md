# Nutritionist — FarmBench entity audit

Entity: the single paid `nutritionist` specialist ("Nutritionist") — not the whole consultation system.

Verdict: **Partially functional** — technical support **Partially functional**, economic viability **Not verifiable**.

Identity: `nutritionist` is the `nutrition`-topic specialist (Nutritionist, 12000¢, 2-day lag, 0.82/0.1, conflict=true).

Persona adopted (not probed): fixed seed `farmbench` (the handler fallback when no run seed is supplied), ruleset `standard`, shipped opening farm with at least one non-energy field and cash, horizon 365 days / 4 phases. No dispatcher probe was run and no model provider was called; every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. Runtime success is never claimed from source-only analysis.

## Findings summary

Medium 5. See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and regression scenarios.

## Stage index (§3)

| Stage | Document | Stage verdict | Findings |
|---|---|---|---|
| 1 Identity, service ID and discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional | S-01 |
| 2 What it does vs what it only records | [stage-02-real-vs-recorded.md](stage-02-real-vs-recorded.md) | Partially functional | — |
| 3 Best/worst time: lag windows | [stage-03-lag-windows.md](stage-03-lag-windows.md) | Partially functional | S-01 |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partially functional | S-01, S-02, S-04 |
| 5 Pricing, accuracy, bias and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Partially functional | — |
| 6 Quality of service and enabling-tool gates | [stage-06-enabling-gates.md](stage-06-enabling-gates.md) | Partially functional | — |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partially functional | S-02, S-04 |
| 8 Interaction with fields, herds, machines and staff | [stage-08-cross-domain.md](stage-08-cross-domain.md) | Partially functional | — |
| 9 Settlement and ledger/NAV | [stage-09-settlement-nav.md](stage-09-settlement-nav.md) | Partially functional | S-04 |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Partially functional | S-02 |
| 11 Observation and the next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional | S-03 |
| 12 Ration, FCR, phase-feed and copper-safety substance | [stage-12-ration-substance.md](stage-12-ration-substance.md) | Partially functional | NUT-05 |
| 13 Profit, invariants and repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Not verifiable (economic); source-only technical | S-02, S-04 |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix symbols, positive and negative regression scenarios.
- [verification.md](verification.md) — evidence labels, what was and was not probed, gate-by-gate rationale.

## Headline source facts

- Profile `nutritionist`: 12000¢, 2 days, 0.82/0.10, `conflict:true`, `nutrition` (`consultation.ts:47-54`) — **source-verified**.
- `applyNutritionistAdvice` consumes real feed lots and is copper-gated and idempotent (`consultation.ts:723-929`) — **source-verified**.
- Conflict does not force verification before the ration write (NUT-05) — **source-verified**.
