# Stage 1 - Meter truth

Goal: the export meter accrues only state-derived surplus kWh, with caller price and quantity arguments ignored at `sell_power_export`.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_power_export` canonical with `settle_power_export` alias in `diversificationToolEntries` | committed-artifact |
| Reachable | pass | needs a converted energy site and live grid at settlement | source-verified |
| Executed | pass | both names route to `settlePowerExportTool(state, args, alias)` | source-verified (`src/farmbench/tools/registry/diversification.ts:97-124`) |
| Effective | **partial** | `powerExportQuoteCents` computes `exportableKwh` without a grid-up check; `settlePowerExport` refuses while the grid is down but reports `exportMeterKwh: quote.exportableKwh` and leaves the balance intact, so the meter keeps accruing across outage days (`src/farmbench/engine/power-system.ts:630-665`). Caller `priceCents`/`tariffCentsPerKwh`/`exportKwh` are ignored (`:105-108`). | source-verified |
| Observable / recoverable | pass | `GRID_DOWN` carries `enablingTool: get_power_status` | source-verified |
| Settled / durable | pass | once key `power-export-settlement:<year>:<creditSequence>` | source-verified |

## Trace

- Owner symbols: `src/farmbench/engine/power-system.ts#settlePowerExport` (630), `#powerExportSettlementOnceKey`, `#powerExportQuoteCents`; `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`.

## Findings

- **MEX-02 (Medium)** the export meter accrues while the grid is down.
