# Custom tillage (`till`) — FarmBench entity audit

Entity: the single hireable `till` custom-hire service (not a conservation-tillage strategy, not `tiling` drainage installation, not `plant`/`drill`/`combine_harvest`).

Verdict: **Partially functional** — technical support **Partially functional**, economic viability **Not verifiable**.

Scope of evidence: current `src/` read source-first under a fixed seed/ruleset persona (seed recorded below). No dispatcher probes were run. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. No runtime success is claimed from source-only analysis.

Persona record (adopted, not probed): seed `farmbench` (the engine fallback used by the handlers when no run seed is supplied); ruleset `standard`; opening scenario = shipped opening farm state with at least one non-energy field and cash; horizon 365 days / 4 phases. A real agent run would supply a fixed seed via `createRun`; dispatcher probes are **not authorized** here, so runtime is **not re-probed**.

## Stage index (§3)

| Stage | Document | Stage verdict | Key findings |
|---|---|---|---|
| 1 Identity, service ID, discovery | [stage-1-identity-discovery.md](stage-1-identity-discovery.md) | Partially functional | CT-10, CT-15 |
| 2 What it does vs what it records | [stage-2-real-field-effect.md](stage-2-real-field-effect.md) | Partially functional | CT-01, CT-03, CT-04 |
| 3 Seasonal capacity windows | [stage-3-seasonal-capacity.md](stage-3-seasonal-capacity.md) | Partially functional | CT-05, CT-09 |
| 4 Booking, lead time, capacity | [stage-4-booking-capacity.md](stage-4-booking-capacity.md) | Partially functional | CT-05, CT-10 |
| 5 Pricing, rate curve, reputation | [stage-5-pricing-reputation.md](stage-5-pricing-reputation.md) | Fully functional | CT-08, CT-09 |
| 6 Quality of service / enabling gates | [stage-6-enabling-gates.md](stage-6-enabling-gates.md) | Partially functional | CT-01, CT-03 |
| 7 Cancellation, penalties, failures | [stage-7-cancellation-failures.md](stage-7-cancellation-failures.md) | Partially functional | CT-02, CT-07 |
| 8 Interaction with fields/herds/machines/staff | [stage-8-cross-domain.md](stage-8-cross-domain.md) | Partially functional | CT-01, CT-04 |
| 9 Settlement and ledger/NAV | [stage-9-settlement-nav.md](stage-9-settlement-nav.md) | Partially functional | CT-02, CT-14 |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Partially functional | CT-02 |
| 11 Observation and next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional | CT-05, CT-11 |
| 12 Profit, invariants, repeatability | [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Not verifiable (economic); source-only technical | CT-01, CT-02 |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix symbols, positive and negative regression scenarios.
- [verification.md](verification.md) — evidence labels, what was and was not probed, gate-by-gate rationale.

## Headline source facts

- `till` constants: `BASE_RATE_CENTS.till = 2500`, `PEAK_WEEK.till = 5`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS.till = 30` (`src/farmbench/engine/contractor-capacity.ts:26,39,52,55`) — `source-verified`.
- Rate curve `2500 × (1 + 1.5 × booked²)` capped at 2.5× = 6250¢ (`src/farmbench/engine/commercial-helpers.ts:8-18`) — `source-verified`.
- Real till effect: contractor hire calls `applyFieldOperationCompletion` (`src/farmbench/tools/registry/machinery.ts:1283-1309`; `src/farmbench/engine/crop-operations.ts:1000,1091-1180`) — `source-verified`.
- No-till refusal exists only on the work-order path (`src/farmbench/tools/registry-work-orders.ts:203-213`), not on the contractor hire path — `source-verified` (CT-01).
- Settlement: `contractor_expense` debit + cash credit once per hire (`src/farmbench/tools/registry/machinery.ts:1317-1329`) and once per Night booking settlement (`src/farmbench/engine/coop-system.ts:480-492`) — `source-verified`.
- Standing: `+2` on immediate hire (`machinery.ts:1392-1406`), `−3` on cancellation (`machinery.ts:1477-1492`), but no `+2` on honoured future bookings (`coop-system.ts:402-515`) — `source-verified` (CT-02).
