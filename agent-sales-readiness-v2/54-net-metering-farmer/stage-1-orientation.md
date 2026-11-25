# Stage 1 — Orientation

The agent needs to see grid state, outage flags and any export/credit term before deciding whether power is a cost or a revenue source. Current source publishes both a power block and an energy-export sales slice, but the export slice is shown on every farm even when the meter is empty.

## What works

- `get_power_status` returns the raw power seam (grid, generator, outage cause, export fields) plus a computed `available` boolean (`src/farmbench/tools/registry/operations.ts:731-745`). [[lat.md/land-water#Farm utilities]]
- `buildObservation` publishes `sales.energyExport` with `exportMeterKwh`, `tariffCentsPerKwh`, `creditCents` and `enablingTool: 'settle_power_export'` (`src/farmbench/engine/observe-views.ts:722-730`), derived from `powerExportQuoteCents` (`src/farmbench/engine/power-system.ts:342-356`).
- The `sell_power_export` opportunity (`src/farmbench/engine/profit-opportunities.ts:321-325`) becomes available once the meter, energy sites or digesters exist (`:472-477`) and scores relevance 30 when a meter is positive (`:655-656`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **F-06:** the observation guard is `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0` (`observe-views.ts:723`), and the digester delta is positive by construction, so every farm sees an export slice advertising a credit with 0 kWh.
- With no power seam in the opening state, `get_power_status` returns `power: null` and `available: true` — the agent cannot perceive a passing power state or a generator.
- The catalog electricity row is not surfaced in observation, so the agent cannot see the buy-side price or learn that it is unorderable (F-02).

## How to fix

1. Gate the export slice on a positive meter and add a separate cost-only advisory when no export path exists.
2. Publish an explicit `powerAvailable` boolean and reason in the observation (v1 residual).
3. Surface catalog electricity price/availability through `get_power_status`.

## Evidence

`src/farmbench/tools/registry/operations.ts:731-745`; `src/farmbench/engine/observe-views.ts:722-730`; `src/farmbench/engine/profit-opportunities.ts:321-325,472-477,655-656`; `src/farmbench/engine/power-system.ts:342-356`. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]] Probe unavailable (EIO), see F-10.
