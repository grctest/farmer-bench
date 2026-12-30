# 07 — Observation and alerts

**Stage verdict: partially functional** — the meter is fully visible from `get_power_status` and `buildObservation`, but not from `get_enterprise_status`, and there is no alert or explicit settlement deadline for a standing balance.

## Evidence matrix — observation surfaces

| Surface | Symbol / file | What it discloses | Class |
|---|---|---|---|
| `get_power_status` | `operations.ts:1045-1113` | `power` (all meter fields), `exportQuote` (`exportableKwh`, `tariffCentsPerKwh`, `buyCentsPerKwh`, `gridDown`, `creditCents`), `gridExportShare`, `settlementDueDay: 365`, `lastExportDay`, `enablingTool: 'settle_power_export'`, `standaloneSurplus` | source-verified |
| `get_enterprise_status` | `diversification.ts:460-610` | `energySiteStatus[].gridExportShare`, `settlementDueDay`, `lastSettledYearIndex`, `conditionFactor`; `energyWeather.settlementDays`; `energyShortfallNote`; **no `exportMeterKwh`, no export quote** | source-verified — **F-PE-05** |
| `buildObservation` | `observe-views.ts:4164-4232` (`infrastructure.power`) and `observe-views.ts:2637-2671` (`sales.energyExport`) | `exportMeterKwh`, `exportTariffCentsPerKwh`, `exportCreditCents`, `exportGridDown`, `exportedKwh`, `exportCreditTotalCents`; sales slice `exportSharePct: 50`, `enablingTool` | source-verified |
| Observation type declarations | `observe.ts:3517-3540` (`energyExport`), `observe.ts:4570-4578` (`infrastructure.power`) | Both typed and populated | source-verified |
| Power alerts | `observe-alerts.ts:2010-2014` (outage alert), `:3660-3663` (domain alert), `:5629-5632` (`POWER_UNAVAILABLE`, `GRID_OUTAGE_REPORTED`, etc.) | Disclose outage and enabling tools | source-verified |
| Export-meter alert | none in `observe-alerts.ts` (no `exportMeterKwh` references) | A positive balance raises no alert and no deadline | source-verified — **F-PE-05** |
| Profit-opportunity lever | `profit-opportunities.ts:355-359, 641-646, 1063-1066` | `sell_power_export` lever advertised with the meter tool when balance > 0 | source-verified |
| Standalone surplus advisory | `diversification.ts:598-606`; `power-system.ts:664-696` | `standalonePowerSurplusKwh` with `creditTool: 'sell_power_export'`; explicitly documented as advisory with no public settlement tool | source-verified |

## Required disclosure checklist

| Item | Disclosed? | Where |
|---|---|---|
| Metered kWh | yes | `get_power_status.exportQuote.exportableKwh`, `buildObservation` (`infrastructure.power.exportMeterKwh`, `sales.energyExport.exportMeterKwh`) |
| Export share | yes | `get_power_status.gridExportShare`, `get_enterprise_status.energySiteStatus[].gridExportShare`, `energyExport.exportSharePct` |
| Price | yes | `exportQuote.tariffCentsPerKwh`, `exportTariffCentsPerKwh` |
| Receivable | yes | `exportQuote.creditCents`, `exportCreditCents` |
| Settlement due date | partial | `settlementDueDay: 365` is published (static), but it is not a per-meter deadline and no alert fires as it approaches |
| Next enabling tool | yes | `enablingTool: 'settle_power_export'` on `get_power_status`, `settle_energy_contracts` on the no-balance rejection |
| Hidden balance friction | **yes — Medium** | the balance is absent from `get_enterprise_status` and from alerts |

## Complete trace

- **Tool**: `get_power_status` (phase `*`) and `get_enterprise_status` (phase `*`).
- **Handler**: both read persisted `extendedSystems.power` / `diversified` state; no caller input affects them.
- **Engine mutation**: none (read-only).
- **Observation**: `buildObservation` reads `powerExportQuoteCents(state)` at assembly time (`observe-views.ts:2637`), and the infrastructure block reads the raw meter.
- **Ledger/NAV**: NAV receivable reads the same quote (`scoring.ts:908`).
- **Durability**: read paths only.

## Findings

- **F-PE-05 (Medium)**: no export-meter alert and no settlement deadline; `get_enterprise_status` does not publish `exportMeterKwh` or the quote. The only affordances are `get_power_status` and the profit-opportunity lever, and the profit lever is capped (`MAX_OBSERVED_OPPORTUNITIES = 8`), so a busy farm can crowd it out for a round.
- **F-PE-03 (Medium)**: the quote (and therefore the receivable shown in NAV) reads zero during an outage even though the meter is intact.

