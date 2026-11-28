# Custom planting — FarmBench entity audit (re-run 2026-11-28)

Entity: the single hireable `plant` custom-hire service. This re-audit re-derived every claim from current `src/` and `lat.md/`; the 2026-11-27 deliverables were replaced, not edited.

Verdict: **Partially functional** — technical support **Partially functional**, economic viability **Not verifiable**.

Identity: `plant` is a first-class `ContractorService` with engine label and operation `plant`.

Persona adopted (not probed): fixed seed `farmbench` (handler fallback), ruleset `standard`, shipped opening farm with a real non-energy field and positive cash, horizon 365 days / 1,460 ticks / four phases. No dispatcher probe or model provider was run; runtime success is never claimed.

Re-verification outcome: C-05 and a partial mitigation was noted are **now-fixed** since the prior audit; new finding H-01 was added.

## Findings summary

| Severity | Open | Now-fixed |
|---|---|---|
| Medium | 4 | 1 |
| Low | 2 | 0 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index (§3)

| Stage | Document | Stage verdict | Findings |
|---|---|---|---|
| 1 Identity, service ID and discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional | C-01, C-04, H-01 |
| 2 What it does versus what it only records | [stage-02-real-field-effect.md](stage-02-real-field-effect.md) | Partially functional | C-05 |
| 3 Best and worst time to hire: seasonal capacity windows | [stage-03-seasonal-capacity.md](stage-03-seasonal-capacity.md) | Partially functional | C-01, C-02, C-03, C-04 |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partially functional | C-02, C-03, H-01 |
| 5 Pricing, rate curves and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Partially functional | C-04 |
| 6 Quality of service and enabling-tool gates | [stage-06-enabling-gates.md](stage-06-enabling-gates.md) | Partially functional | C-03, H-01 |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partially functional | C-05 |
| 8 Interaction with fields, herds, machines and staff | [stage-08-cross-domain.md](stage-08-cross-domain.md) | Partially functional | H-01 |
| 9 Settlement and ledger/NAV | [stage-09-settlement-nav.md](stage-09-settlement-nav.md) | Partially functional | C-05 |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Fully functional | — |
| 11 Observation and the next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional | C-01, C-03, PLANT-06 |
| 12 Profit, invariants and repeatability | [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Not verifiable (economic); source-only technical | C-05 |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked, re-verified findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — evidence labels, probe status and what remains unproved.

## Headline source facts

- `BASE_RATE_CENTS.plant = 3200`, `PEAK_WEEK.plant = 6`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS.plant = 30` (`contractor-capacity.ts:60-99`); cap `2.5 x 3200 = 8000` cents/acre. — **source-verified**.
- Real field effect via `applyFieldOperationCompletion` (`machinery.ts:2923-2948`; Night `coop-system.ts:788-799`) — **source-verified**.
- Immediate use is rejected with `ENABLING_TOOL_REQUIRED` naming `plant_field` (`machinery.ts:2078-2099`); seed and soil-temperature gates stay with the enabling action. — **source-verified**.
- `lat.md/machinery-labor.md:69` publishes peak 6 for till while `PEAK_WEEK.till = 5` (`contractor-capacity.ts:80`) — **source-verified drift** (C-04).
