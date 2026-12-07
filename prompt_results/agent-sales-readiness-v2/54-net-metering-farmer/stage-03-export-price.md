# Stage 6-7: Export path and caller price

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Meter credit | `creditPowerExportMeter` (engine) | internal | adds metered kWh, bumps sequence | `exportMeterKwh += kwh` | from energy settlement | `extendedSystems.power.exportMeterKwh` | surfaced by `get_power_status` exportQuote | none | `engine/power-system.ts:503-544` | source-verified |
| Export sale | `sell_power_export` | order 132.4 | `settlePowerExportTool` | zeroes meter, accumulates exported kWh and credit total | outage only touches night | `power.exportedKwh`, `exportCreditTotalCents`, last export stamp | quote in data; `get_power_status` | posts `cash`/`other_income` | `tools/registry/diversification.ts:299-310`; `engine/power-system.ts:598-719` | source-verified |
| Export alias | `settle_power_export` | order 132.5 | same handler | same | same | same | `aliasOf` marker | same | `tools/registry/diversification.ts:311-322` | source-verified |
| Caller price | both tools | phase `M/A/E` | filters `priceCents`, `tariffCentsPerKwh`, `exportKwh` | engine tariff only | none | n/a | `ignoredArgs` echoed | engine quote | `tools/registry/diversification.ts:106-118` | source-verified |

## Trace

- The export path exists and is functional. `settlePowerExport` refuses during an outage with `GRID_DOWN` while keeping the meter intact (`engine/power-system.ts:624-634`), refuses a duplicate same-year settlement by sequence (`:635-655`), refuses an empty meter with `NO_POWER_EXPORT` naming `settle_energy_contracts` (`:656-665`), and otherwise posts `cash`/`other_income` at the engine tariff and clears the meter (`:666-718`).
- Caller-supplied price and quantity are rejected: both tools echo them as `ignoredArgs` and settle from `powerExportQuoteCents(state)` (`tools/registry/diversification.ts:106-118`; `engine/power-system.ts:575-595`).
- The lien gate applies to `power_export` and every energy-site id (`tools/registry/diversification.ts:83-96`).
- Limitation: the meter is only credited by `settleEnergyContracts` (`engine/diversified-enterprises.ts:907-909`). `creditStandalonePowerSurplus` exists but is explicitly advisory with no public settlement tool (`tools/registry/diversification.ts:545-551`; `engine/power-system.ts:566-572`). An agent without a converted energy site cannot generate any exportable kWh.
