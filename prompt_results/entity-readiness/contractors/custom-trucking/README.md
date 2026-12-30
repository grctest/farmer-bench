# The custom trucking contractor (FarmBench individual-entity audit)

Audit of the `trucking` custom-hire service ("Custom trucking") against
`prompts/plan-prompt/contractors-06-custom-trucking.md`. Source re-derived on
2026-12-28. No runtime probe was executed.

## Verdict

**Partially functional** (source-verified; runtime not re-probed).

- Technical support: the service is exposed, reachable, executed, settled and
  durable in current source. The core recorded-only loop works end to end on
  static reading (identity, seeded pool, Gaussian booked share, rate curve and
  ceiling, 8-week quote surface, quote-floor gate, standing-adjusted capacity,
  25% forfeiture and −3/+2 standing, ledger and NAV). Remaining issues are one
  medium agent-economics gap and four low-severity observation/schema drifts.
- Economic result: **not re-probed**. No fixed-seed 365-day dispatcher run was
  performed, so neither technical success nor profitability is asserted at
  runtime. 900¢/acre is a published reference, not a profitability claim.

## Evidence classes used

- `source-verified` — read from the current `src/` tree in this pass.
- `committed-artifact` — existing tests/docs in the repo; not executed.
- `historical` — prior report state quoted only for continuity.
- `runtime-probed` — none in this pass.

## Scope

Only the `trucking` custom-hire service and the systems it directly touches:
the contractor capacity model, the `hire_contractor` / `get_contractor_market`
/ `get_machinery_status` / `get_shared_market` / `cancel_contractor_booking`
surface, the Night contractor settlement, the real delivery path's CDL and axle
gates, ledger/NAV, and the observation/alert readouts.

## Report contents

- [verification.md](verification.md) — anchor and document check
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [01-identity-discovery.md](01-identity-discovery.md) — identity, service id, discovery
- [02-recorded-vs-actual.md](02-recorded-vs-actual.md) — recorded-only vs real grain movement
- [03-seasonal-capacity.md](03-seasonal-capacity.md) — pool, peak week, Gaussian share
- [04-booking-capacity.md](04-booking-capacity.md) — booking, lead time, crew-days
- [05-pricing-reputation.md](05-pricing-reputation.md) — rate curve, ceiling, quote floor
- [06-quality-enabling-gates.md](06-quality-enabling-gates.md) — CDL/exemption, axle, delivery gates
- [07-cancellation-failures.md](07-cancellation-failures.md) — cancellation, penalty, failure paths
- [08-interactions.md](08-interactions.md) — fields, herds, machines, staff, distinct services
- [09-settlement-nav.md](09-settlement-nav.md) — ledger, NAV, once-posting
- [10-standing-reputation.md](10-standing-reputation.md) — standing band and capacity factor
- [11-observation-next-tool.md](11-observation-next-tool.md) — observation, alerts, next enabling tool
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) — profit, invariants, repeatability

## Method

- Read `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`,
  `lat.md/marketing-channels.md`, `lat.md/crop-operations.md`,
  `lat.md/compliance-trade.md`, `lat.md/events-markets.md`, `lat.md/finance.md`,
  `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `README.md` and `CHANGELOG.md`.
- Traced the live source from `TOOL_REGISTRY` through
  `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`,
  `validateToolArgs`/`normalizeToolArgKeys`, `invokeTool`, handler, engine
  mutation, scheduler/Night caller, observation, ledger/NAV and invariants.
- Did not run `bun test`, the full check chain, or a live model provider, and
  did not modify `src/`, tests, catalogs, config or `lat.md/`.

## Overall stage matrix

| Stage | Status | Evidence class |
|---|---|---|
| 01 Identity / discovery | Pass | source-verified |
| 02 Recorded-only vs actual | Pass | source-verified |
| 03 Seasonal capacity | Pass (peak 31, 3-week spread, 50 base) | source-verified |
| 04 Booking / lead time | Pass with 8-week (not 9-week) scan note | source-verified |
| 05 Pricing / reputation | Pass | source-verified |
| 06 Enabling gates | Pass (delivery path gates intact) | source-verified |
| 07 Cancellation / failures | Pass (one misleading immediate-trucking requirement) | source-verified |
| 08 Interactions | Pass (distinct from hauling/harvest/till/plant) | source-verified |
| 09 Settlement / NAV | Pass | source-verified |
| 10 Standing / reputation | Pass | source-verified |
| 11 Observation / next tool | Partial (no trucking-specific alert; type drift) | source-verified |
| 12 Profit / invariants / repeatability | Source-consistent; not re-probed | source-verified / not runtime-probed |

## Evidence classes per stage

Every claim below is `source-verified` unless explicitly labelled otherwise.
The only `committed-artifact` notes are the repository tests quoted in stage 12;
they were read, not executed. No `runtime-probed` claim is made anywhere in
this report.