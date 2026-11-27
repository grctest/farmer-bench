# Custom planting — FarmBench entity audit

Entity: the single hireable `plant` custom-hire service (not a strategy, not an owned-machine audit, not `tiling`/`plant`/`drill` as applicable).

Verdict: **Partially functional** — technical support **Partially functional**, economic viability **Not verifiable**.

Identity: `plant` is a first-class `ContractorService` with engine label "Custom planting"; it maps to operation `plant` and is distinct from `drill` (same operation, different base rate and pool).

Persona adopted (not probed): fixed seed `farmbench` (the handler fallback when no run seed is supplied), ruleset `standard`, shipped opening farm with at least one non-energy field and cash, horizon 365 days / 4 phases. No dispatcher probe was run and no model provider was called; every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. Runtime success is never claimed from source-only analysis.

## Findings summary

Medium 4, Low 2. See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and regression scenarios.

## Stage index (§3)

| Stage | Document | Stage verdict | Findings |
|---|---|---|---|
| 1 Identity, service ID, discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional | C-04 |
| 2 What it does vs what it only records | [stage-02-real-field-effect.md](stage-02-real-field-effect.md) | Partially functional | PLANT-06 |
| 3 Seasonal capacity windows | [stage-03-seasonal-capacity.md](stage-03-seasonal-capacity.md) | Partially functional | C-01, C-02, C-03 |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partially functional | C-02, C-03, C-05 |
| 5 Pricing, rate curves and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Fully functional | C-04 |
| 6 Quality of service / enabling gates | [stage-06-enabling-gates.md](stage-06-enabling-gates.md) | Partially functional | PLANT-06 |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partially functional | C-05 |
| 8 Interaction with fields/herds/machines/staff | [stage-08-cross-domain.md](stage-08-cross-domain.md) | Partially functional | — |
| 9 Settlement and ledger/NAV | [stage-09-settlement-nav.md](stage-09-settlement-nav.md) | Partially functional | C-05 |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Fully functional | — |
| 11 Observation and next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional | C-01, C-03, PLANT-06 |
| 12 Profit, invariants and repeatability | [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Not verifiable (economic); source-only technical | C-05 |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix symbols, positive and negative regression scenarios.
- [verification.md](verification.md) — evidence labels, what was and was not probed, gate-by-gate rationale.

## Headline source facts

- `BASE_RATE_CENTS.plant = 3200`, `PEAK_WEEK.plant = 6`, `BASE_POOL_CREW_DAYS.plant = 30`, spread 3 (`contractor-capacity.ts:68,81,86,97`) — **source-verified**.
- Cap 2.5 × 3200 = 8000¢/acre (`commercial-helpers.ts:13,16-29`) — **source-verified**.
- Immediate use rejected `ENABLING_TOOL_REQUIRED → plant_field` (`machinery.ts:2066-2088`); Night requires a bound `plant_crop` order (`coop-system.ts:711-722,1121-1127`) — **source-verified**.
- Compact observation has no `plant` quotes block (`observe-views.ts:3317-3343`) — **source-verified** (PLANT-06).
