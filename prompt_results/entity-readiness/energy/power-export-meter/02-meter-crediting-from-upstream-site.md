# 02 — Meter crediting from an upstream site

**Stage verdict: partially functional** — the credit path is real and once-only, but the export share is silently discarded if the grid is down when the site settles.

## Evidence matrix — crediting from a site settlement

| Gate | Symbol / file | Evidence | Class |
|---|---|---|---|
| Single kWh authority | `settleEnergyContracts`, `diversified-enterprises.ts:1061-1290` | Computes `kwhGenerated` from persisted `site.capacityKw`/`performanceRatio`, `structure.condition`, `operatingFraction` and state-derived weather; splits `exportKwh = round(kwhGenerated * ENERGY_GRID_EXPORT_SHARE)` and `contractedKwh = kwhGenerated - exportKwh` (`:1164-1166`) | source-verified |
| Meter is credited with the export share only | `creditPowerExportMeter(settledState, exportKwh)`, `:1268` | Called once on the success path after the contracted cash posting | source-verified |
| Same site-year cannot credit twice | `due` filter (`:1071-1076`): `site.lastSettledYearIndex !== clock.yearIndex && !hasLedgerOnceKey(energySettlementOnceKey(site, year), yearIndex)`; `lastSettledYearIndex` stamped at `:1250`; ledger once key `energy-settlement:<site>:<year>` (`:1215`) | Second call returns `ALREADY_SETTLED` (`:1076-1084`) | source-verified |
| Caller cannot supply kWh or share | `settle_energy_contracts` handler `invoke: (state) => ...` (`diversification.ts:294`) ignores all args; schema fallback for the tool is `['action']` only | No kWh/share argument is read or trusted | source-verified |
| Meter consumes state, not a label | `kwhGenerated` derives from `site` + persisted structure condition + `weatherForRunDay(energyWeatherSeedForState(state))`; `ENERGY_SETTLEMENT_DAYS = 365` fixed horizon (`:1087`) | No caller weather/season window accepted | source-verified |
| Grid-down credit behaviour | `creditPowerExportMeter` early-returns `state` when `power.extendedSystems.power.gridUp === false` (`power-system.ts:627-629`) | The export kWh are never credited; no notice and no meter change | source-verified — **F-PE-04** |
| Year-end auto credit | `settleEnergyAtYearEndNight`, `systems.ts:146-198` (folded into the `finance` tick slot at `:298-306`) | Runs on `completedClock.phase === 'night'`, `day === 365`; calls `settleEnergyContracts` then `settlePowerExport` | source-verified |

## Complete trace

- **Tool**: `settle_energy_contracts` (`diversification.ts:289-330`, phase `M/A/E`, no args read).
- **Handler**: computes the 365-day solar/wind weather from state, then calls `settleEnergyContracts(state, state.clock, {solarMjSeasonTotal, windMultiplier})`.
- **Engine mutation**: `settleEnergyContracts` posts contracted cash once per site-year and calls `creditPowerExportMeter(settledState, exportKwh)`; the meter records `exportMeterKwh`, increments `exportCreditSequence`, and retains `exportedKwh`/totals.
- **Scheduler/Night**: the same settlement runs automatically at night on day 365 through the finance system.
- **Persisted state**: `extendedSystems.diversified.energySites[].lastSettledYearIndex`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, and `extendedSystems.power.exportMeterKwh`, `exportCreditSequence`.
- **Invariants**: `assertDiversifiedState` validates site settlement stamps; `assertLeverageState` validates power meter fields and `lastExportSequence ≤ exportCreditSequence`.
- **Observation**: `get_enterprise_status.energySiteStatus[].lastSettledYearIndex`; `get_power_status.exportQuote`.

## What fails

- **F-PE-04 (Medium)**: when `gridUp === false` at the moment a site-year settles (e.g. the year-end Night pass lands during an outage), the export share is dropped — `creditPowerExportMeter` returns the input state and `settleEnergyContracts` still reports `exportKwh` in `data` as if metered. The site is stamped `lastSettledYearIndex`, so the kWh can never be recovered. There is no notice and no warning to the agent.
- **F-PE-05 (Medium)**: the meter balance is not in `get_enterprise_status`.

## Provenance note

`lat.md/enterprise-economics.md` and `lat.md/machinery-labor.md` describe the split and once-key discipline; current code matches except for the grid-down drop above.

