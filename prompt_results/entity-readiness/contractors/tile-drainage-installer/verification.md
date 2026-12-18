# Verification and method

## What this audit is

A read-only, source-first audit of one hireable service, `tiling` ("Tile drainage installation"), against the end-to-end operational loop in `prompts/plan-prompt/contractors-04-tile-drainage-installer.md`. No source, test, catalog, configuration or `lat.md/` file was modified. No test, check chain or benchmark run was executed. No live model provider was called. No dispatcher probe was run.

## Recorded parameters

| Parameter | Value |
|---|---|
| Seed | `tile-audit-2026` (declared; not executed, so no draw was consumed) |
| Ruleset | `realism_v1` (`run-config.ts#resolveRunConfig`), difficulty `standard`, observability `full` |
| Opening scenario | `standard` / `buildStartingState`: F-001 40 ac, soil class B, 10,000,000¢ cash, no tile drainage |
| Horizon | 365 days / 1,460 ticks |
| Runtime | **Not re-probed** |

## Evidence policy

- **source-verified** — read from the current working-tree source.
- **committed-artifact** — read from tests/docs present in the tree (dated evidence; not proof the source still behaves identically).
- **runtime-probed** — none. Every runtime-success claim is therefore marked not re-probed.
- **historical** — prior reports. The pre-existing report in this folder was read only after the findings were formed; none of its claims are used as current evidence.

Source-derived arithmetic is used only for impossibilities and magnitudes (capacity, rates, blowout expectation, cost). It cannot prove a dispatcher path succeeds.

## Design documents read

`lat.md/machinery-labor.md`, `scheduler.md`, `land-water.md`, `weather.md`, `crop-operations.md`, `finance.md`, `finance-night.md`, `scoring.md`, `simulation.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus targeted sections of `validity.md`, `invariants.md`, `design-decisions.md`, `events-markets.md`; root `README.md` and `CHANGELOG.md`.

## Source inspected

Engine: `contractor-capacity.ts`, `commercial-helpers.ts`, `coop-system.ts`, `tile-drainage.ts`, `agronomy-field-weather.ts`, `agronomy.ts`, `soil.ts`, `labor-system.ts`, `automation.ts`, `water-operations.ts`, `infrastructure-service.ts`, `crop-operations.ts`, `crop-interventions.ts`, `community.ts`, `reputation.ts`, `scoring.ts`, `ledger.ts`, `tax.ts`, `market-system.ts`, `competitor-arena.ts`, `run-config.ts`, `scenario.ts`, `state/invariants-extra.ts`, `labour-management.ts`.

Tools/runner: `tools/registry.ts`, `tools/registry-types.ts`, `tools/registry/machinery.ts`, `tools/registry/machinery/hire-contractor.ts`, `tools/registry/foundation.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/infrastructure.ts`, `tools/registry/field-work.ts`, `tools/registry/water-operations.ts`, `tools/tool-codes.ts`, `runner/dispatcher.ts`.

Committed artifacts: `tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts`, `contractors-custom-tillage.test.ts`, `contractor-quote.test.ts`, `src/farmbench/catalog/source-register.ts`, `src/farmbench/catalog/data/parcels.json`.

## Key source facts pinned by this audit

- `BASE_RATE_CENTS.tiling = 12_000`, `PEAK_WEEK.tiling = 38`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS.tiling = 12`, `CONTRACTOR_CANCELLATION_PCT = 0.25`, `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`.
- `contractorPoolCrewDays = max(1, round(12 × (0.85 + 0.3 × draw)))`; `contractorBookedShare = clamp(exp(-0.5·((w−38)/3)²) × (0.55 + 0.45·noise))`.
- `contractorRate = min(base × 2.5, ceil(base × (1 + 1.5·booked²)/10) × 10)`.
- `contractorAllocationFactor = 0.8 + clamp(score,0,100)/250`; `contractorAvailableCrewDays` caps at physical free days.
- `DEFAULT_TILE_SYSTEM = {spacingM 15, depthM 1.1, drainageCoefficientMmPerDay 12, installCostCentsPerAcre 95_000}`.
- The immediate and booked tiling effects call `installTile` through `contractorTileInstallEffect`; the ledger debit is `structures` on success, `contractor_expense` otherwise; `+2` standing on honour, `−3` on forfeiture.

## Limits

- No runtime behaviour was executed, so pool exhaustion, settlement ordering, observation output and terminal-state survival are reasoned from source only.
- The audit covers the `tiling` service and the systems it directly depends on; whole-farm subsystems were read only where they change the tiling outcome.
- The economic figures in `12-profit-repeatability.md` are analytic bounds from published constants, not measured run results.
