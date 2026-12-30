# Stage 6 — Export path

## Question

Search the dispatcher for any grid-export or power-sale tool; record its
absence or notice-only behavior.

## Tools found

- `sell_power_export` — `src/farmbench/tools/registry/diversification.ts:337`,
  phase `M/A/E`, canonical metered-export settlement tool.
- `settle_power_export` — `diversification.ts:349`, registered alias of
  `sell_power_export` (same handler, `aliasOf: 'sell_power_export'`).
- `settle_energy_contracts` — `diversification.ts:289`, annual energy-site
  settlement that credits the export meter.
- `convert_field_to_energy` — `diversification.ts:218`, creates a solar/wind
  site.
- `get_power_status` — `src/farmbench/tools/registry/operations.ts:1045`,
  publishes the export quote and, optionally, a standalone surplus quote.
- There is **no** `buy_electricity`, `purchase_power` or grid-import tool and
  no `utility` product row (`get_input_market` shows 73 products, none
  `utility`).

## Settlement authority

- `settlePowerExport` (`src/farmbench/engine/power-system.ts:741`) is the only
  export authority. It refuses `GRID_DOWN` while `gridUp === false`, refuses
  `ALREADY_SETTLED` via the `power-export-settlement:year:sequence` once key
  (`powerExportSettlementOnceKey`, `:730`), and refuses `NO_POWER_EXPORT` when
  the meter is empty, naming `enablingTool: 'settle_energy_contracts'`.
- The export meter is credited only by `creditPowerExportMeter`
  (`power-system.ts:623`). Its only live caller is
  `settleEnergyContracts` (`src/farmbench/engine/diversified-enterprises.ts:1268`),
  which credits `round(generatedKwh × ENERGY_GRID_EXPORT_SHARE)` (0.5) when a
  solar/wind site settles at day `ENERGY_SETTLEMENT_DAYS` (365).
- The year-end Night pass (`settleEnergyAtYearEndNight`,
  `src/farmbench/engine/systems.ts:145-200`) settles the contract revenue and
  then calls `settlePowerExport`.

## Probe (`--seed 1`)

- `sell_power_export` with `{priceCents: 1, tariffCentsPerKwh: 99, exportKwh:
  999999}` after an energy-site settlement:
  `code: OK`, `exportKwh: 8749`, `tariffCentsPerKwh: 8`,
  `creditCents: 69992`, `ignoredArgs: ['priceCents','tariffCentsPerKwh','exportKwh']`,
  `cashDelta: 69992`, `otherIncomeDelta: 69992`, meter → 0.
- Immediate replay (`settle_power_export`): `NOTHING_TO_SETTLE`.
- `get_power_status {generatedKwh: 1000}` with a 20 kW auto-transfer generator:
  `standaloneSurplus: { generatedKwh: 1000, meteredKwh: 480,
  enablingTool: 'settle_power_export' }` and `meterAfterQuote: null`.
  Immediately calling `sell_power_export` → `code: NO_POWER_EXPORT`,
  `enablingTool: 'settle_energy_contracts'`.

## What works

- A real, cash-settled export path exists for metered generation from converted
  energy sites; the amount is bounded by site generation × 0.5 export share,
  the tariff is engine-published (8 c/kWh), and it lands in `cash` and
  `other_income`.
- While the meter is full and unsold, `computeNav` counts it as a receivable at
  the same tariff (`src/farmbench/engine/scoring.ts:908`).
- A grid outage strands the meter (`exportGridDown: true`, `creditCents: 0`)
  instead of paying an islanded export.

## What is broken or missing for an agent

- **Standalone generator surplus is quoted but never credited.**
  `creditStandalonePowerSurplus` (`power-system.ts:691`) has **no live caller in
  `src/`** — the only references are `src/farmbench/validity/authority-map.ts:63`
  and unit tests. `get_power_status` (`operations.ts:1101-1107`) calls
  `standalonePowerSurplusKwh` (`power-system.ts:670`) and reports
  `enablingTool: 'settle_power_export'`; that tool then answers
  `NO_POWER_EXPORT`. An agent trying to sell surplus from the generator it was
  told to buy hits a dead end. This blocks the persona's "sell surplus back to
  the grid" loop.
- **Grid import/export is not netted.** Pumping energy costs are never recorded
  against the export meter, so there is no "net" position; the mechanic is a
  one-way export meter. Fine for the current design, but the name
  "net-metering" overstates it.
- **The `sell_power_export` opportunity advertises the wrong tool.**
  `profit-opportunities.ts:355-360` sets `tool: 'settle_energy_contracts'`.

## Fix

1. Either wire a live caller that credits `creditStandalonePowerSurplus` (for
   example, a bounded `meter_standalone_generation` tool that the agent must
   call and the engine validates against installed capacity), or stop
   advertising `enablingTool: 'settle_power_export'` for the standalone quote
   and say explicitly that standalone surplus is advisory-only. The first is
   what makes the persona work.
2. Point the `sell_power_export` opportunity at `sell_power_export` when
   `exportMeterKwh > 0`, keeping `settle_energy_contracts` as the pre-meter
   step.

## Evidence class

`runtime-probed` (`standaloneSurplusQuote`, `settleStandaloneNoMeter`,
`powerExport`, `powerExportReplay`) plus `source-verified`
(`power-system.ts:623,691,741`, `diversified-enterprises.ts:1268`,
`operations.ts:1101`).
