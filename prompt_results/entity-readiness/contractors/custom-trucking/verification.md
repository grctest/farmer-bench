# Verification method and evidence record

Audit of the `trucking` custom-hire contractor service in FarmBench. This document records what was read, what was not run, and the limits of the conclusions.

## Fixed context

| Item | Value |
|---|---|
| Seed | `farmbench-audit-trucking-2026` (recorded for reasoning only; no run was executed) |
| Ruleset | `realism_v1` (the sole ruleset; `resolveRunConfig` always resolves it) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Difficulty / observability | `standard` / `full` (defaults) |
| Livestock detail / spatial | `individual` / 1 m grid, zones enabled (engine defaults) |
| Horizon | 365 days / 1,460 ticks (one crop year), plus reasoning about the year boundary |
| Runtime probe | None. No dispatcher probe was authorized by the operator. |

No value in this audit is asserted as seed-specific runtime output. Where a number depends on the seeded draw (weekly pool, booked share, exact quote), the audit states the formula and a structural inequality instead, and says so.

## Evidence classes

- **source-verified** — read from the current `src/farmbench/**` source in this working tree.
- **committed-artifact** — a test, fixture or document committed in the repository. Dated evidence; it does not prove today's source behaves identically.
- **runtime-probed** — none in this audit.
- **historical** — prior reports or implementation notes. Used only as context, never as current status.

Prior audit material in this folder was treated as historical and was overwritten by this report. The post-remediation notes in the audit prompt were checked against current source: the `distanceChargeCount: 1`/`fuelCents: 0` response, the external-labour gate, the Night cash-affordability deferral and the per-candidate hire hint are present as stated; the remaining capacity/observation items were re-derived independently (TRK-M1/M2/M3/M6/L3).

## What was not run

- No `bun test`, no test file, no `bun run check` or any check-chain gate.
- No live model provider and no AI session.
- No tool dispatcher probe, no 365-day season, no fixed-seed NAV run.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only files under `prompt_results/entity-readiness/contractors/custom-trucking/` were written.

Consequence: technical support is established from source contracts, and economic viability is reasoned from source-derived arithmetic. A source audit can prove a defect or an impossibility (for example, that a 40-acre base-rate hire costs 36,000c for no delivery); it cannot prove that a dispatcher path succeeds or that the entity is profitable.

## Sources read

### Design graph (`lat.md/`, non-test Markdown)

Read in full: `architecture`, `simulation`, `scheduler`, `machinery-labor`, `marketing-channels`, `crop-operations`, `compliance-trade`, `events-markets`, `finance`, `finance-night`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`, `scoring`, `invariants`, `state-model`, `season-workflows`, `enterprise-economics`, `community-welfare`, `engine-support`, `design-decisions`, `error-model`, `agent-memory`, `api-barrels`, `catalog`, `catalog-domains`, `catalog-loaders`, `cli-and-operations`, `cli-commands`, `core-primitives`, `glossary`, `lat`.

Consulted by targeted search rather than full read (UI/peripheral): `web-client` (contractor desk, booking wizard, crew plan references), `operator-dashboard` (no contractor references). Also excluded as instructed: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.

Root `README.md` and `CHANGELOG.md` were read in full.

### Implementation source

- `src/farmbench/engine/contractor-capacity.ts` (full)
- `src/farmbench/engine/commercial-helpers.ts` (full)
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` (full)
- `src/farmbench/tools/registry/machinery.ts` (contractor regions, registry entries)
- `src/farmbench/engine/coop-system.ts` (contractor settlement, forfeiture)
- `src/farmbench/engine/observe-views.ts` (contractor observation slice)
- `src/farmbench/engine/observe.ts` (contractor observation type, external-labour field)
- `src/farmbench/engine/observe-alerts.ts` (contractor booking alerts, scheduled deadlines)
- `src/farmbench/engine/scoring.ts` (NAV obligations)
- `src/farmbench/engine/state/invariants.ts`, `state/invariants-extra.ts`, `state/record-state.ts`, `state/foundation-seams.ts`
- `src/farmbench/engine/labor-system.ts` (Night pass order)
- `src/farmbench/engine/tick.ts` (system order, invariant cadence)
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/labour-management.ts` (external-labour policy)
- `src/farmbench/engine/workforce.ts` (crew pool, recorded-only bookings)
- `src/farmbench/engine/finance/obligations-night.ts` (payable wall)
- `src/farmbench/tools/registry.ts` (registry admission, availability, schema export)
- `src/farmbench/tools/registry/foundation.ts` (`get_shared_market`)
- `src/farmbench/tools/registry/advanced-systems.ts` (`get_competitors`, published services)
- `src/farmbench/tools/input-schema-fallbacks.ts` and `input-schema-fallbacks.json` (provider argument surface)
- `src/farmbench/tools/tool-codes.ts` (external-labour gated set)
- `src/farmbench/runner/dispatcher.ts` (guards, post-call invariants)
- `src/farmbench/tools/registry-work-order-activation.ts` (CDL/axle gate), `engine/task-assignments.ts` (CDL authority), `engine/crop-haul.ts` (haul gate), `tools/registry/logistics.ts` (delivery path), `engine/elevator.ts` (freight constants), `engine/competitor-arena.ts`, `engine/profit-opportunities.ts`.

### Committed artifacts consulted after forming current findings

- `tests/contractor-hire-recorded-only.test.ts`
- `tests/unit/entity-readiness/contractors-custom-trucking.test.ts` (CT-01..CT-17 acceptance regressions)
- adjacent contractor tests only through grep hits for cross-reference.

These are dated evidence of intended behavior, not proof of current behavior; no test was executed.

## Reproducibility of the audit

Every finding cites a file and symbol that can be re-read directly. To reproduce:

1. Read `src/farmbench/engine/contractor-capacity.ts` for the pool, share, rate, ceiling, cancellation and reputation functions.
2. Read `src/farmbench/tools/registry/machinery/hire-contractor.ts` for the hire path and its persisted booking fields.
3. Read `src/farmbench/engine/coop-system.ts` lines ~740-816 and ~1138-1457 for forfeiture and Night settlement.
4. Read `src/farmbench/tools/registry/machinery.ts` lines ~401-498 and ~1946-2047 plus `observe-views.ts` ~5400-5820 for the read surfaces.
5. Read `src/farmbench/engine/scoring.ts` ~1550-1585 and `state/invariants.ts` ~1357-1400 for NAV and uniqueness.

A future runtime pass (authorized dispatcher probe or fixed-seed season) would be able to promote or refute the structural claims; nothing here has been.

## Limits

- Exact seeded values for the recorded seed are not asserted.
- The economic comparison uses published constants (freight 185c/km, 18 km elevator basis, 25 short tons, 56 lb/bu corn) and engine arithmetic; it is illustrative of domination, not a season P&L.
- Findings about multi-year behavior are reasoned from id construction and notice persistence; they were not executed.
- No claim is made about any other contractor service except where it shares the same helper.
