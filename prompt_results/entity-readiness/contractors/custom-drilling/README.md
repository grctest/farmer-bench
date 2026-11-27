# Custom drilling — FarmBench entity audit

Entity: the single hireable `drill` custom-hire service (not a strategy, not an owned-machine audit, not `tiling`/`plant`/`drill` as applicable).

Verdict: **Partially functional** — technical support **Partially functional**, economic viability **Not verifiable**.

Identity: `drill` is a first-class `ContractorService` with engine label "Custom drilling"; it shares the `plant` operation but keeps a distinct 2800¢ base and a tighter 20-crew-day pool.

Persona adopted (not probed): fixed seed `farmbench` (the handler fallback when no run seed is supplied), ruleset `standard`, shipped opening farm with at least one non-energy field and cash, horizon 365 days / 4 phases. No dispatcher probe was run and no model provider was called; every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. Runtime success is never claimed from source-only analysis.

## Findings summary

Medium 3, Low 3. See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and regression scenarios.

## Stage index (§3)

| Stage | Document | Stage verdict | Findings |
|---|---|---|---|
| 1 Identity, service ID, discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional | C-04 |
| 2 What it does vs what it only records | [stage-02-real-field-effect.md](stage-02-real-field-effect.md) | Partially functional | — |
| 3 Seasonal capacity windows | [stage-03-seasonal-capacity.md](stage-03-seasonal-capacity.md) | Partially functional | C-01, C-02, C-03 |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partially functional | C-02, C-03, C-05 |
| 5 Pricing, rate curves and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Fully functional | C-04 |
| 6 Quality of service / enabling gates | [stage-06-enabling-gates.md](stage-06-enabling-gates.md) | Partially functional | — |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partially functional | C-05 |
| 8 Interaction with fields/herds/machines/staff | [stage-08-cross-domain.md](stage-08-cross-domain.md) | Partially functional | — |
| 9 Settlement and ledger/NAV | [stage-09-settlement-nav.md](stage-09-settlement-nav.md) | Partially functional | C-05 |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Fully functional | — |
| 11 Observation and next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional | C-01, C-03, DRILL-06 |
| 12 Profit, invariants and repeatability | [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Not verifiable (economic); source-only technical | C-05 |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix symbols, positive and negative regression scenarios.
- [verification.md](verification.md) — evidence labels, what was and was not probed, gate-by-gate rationale.

## Headline source facts

- `BASE_RATE_CENTS.drill = 2800`, `PEAK_WEEK.drill = 6`, `BASE_POOL_CREW_DAYS.drill = 20`, spread 3 (`contractor-capacity.ts:69,82,86,98`) — **source-verified**.
- Cap 2.5 × 2800 = 7000¢/acre (`commercial-helpers.ts:13,16-29`) — **source-verified**.
- `get_shared_market.contractor` publishes drill 8-week quotes (`foundation.ts:646-676,716-724`) — **source-verified**.
- `buildObservation` drill quotes lack `nextAvailableWeek` (`observe-views.ts:3332-3336`) — **source-verified** (DRILL-06).
