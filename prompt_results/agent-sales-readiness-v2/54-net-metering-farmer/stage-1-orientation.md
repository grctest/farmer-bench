# Stage 1 — Orientation

## Question

Does `buildObservation` surface power state, outage flags and any export/credit
term before decisions?

## What the agent sees

- `buildObservation` in `src/farmbench/engine/observe.ts:5509` projects
  `infrastructure` from `src/farmbench/engine/observe-views.ts:3977`
  (`projectInfrastructureView`).
- When a power seam exists, `observation.infrastructure.power`
  (`src/farmbench/engine/observe-views.ts:4157-4214`) publishes:
  `gridUp`, `cause`, `outageDaysRemaining`, `outageNights`,
  `outageFuelUsedL`, `outageFuelCostCents`, `lastOutage`, `generatorFuelL`,
  `generatorKw`, `autoTransfer`, `installedAutomationLoadKw`,
  `generatorReserveHours`, `pausedAutomation`, `criticalLoads`, and the export
  terms: `exportMeterKwh`, `exportTariffCentsPerKwh`, `exportCreditCents`,
  `exportGridDown`, `exportedKwh`, `exportCreditTotalCents`.
- Conversion opportunity is visible before any commitment:
  `observation.diversified.energyQuotes` is built in
  `src/farmbench/engine/observe.ts:6380-6400` from
  `energyConversionQuote` (`src/farmbench/engine/diversified-enterprises.ts`),
  exposing capital, annual revenue and payback per technology.
- The opportunity slice carries `sell_power_export`
  (`src/farmbench/engine/profit-opportunities.ts:355-360`), which is also in
  `PERSONA_CRITICAL_OPPORTUNITY_IDS` (`src/farmbench/engine/observe.ts:200-212`).

## Probe (`--seed 1`)

- `get_observation` at day 1 morning: `code: OK`,
  `infrastructure.power: null`, `diversified.energyQuotes.length: 2`.
- `get_power_status`: `power: null`, `available: true`,
  `exportQuote: { exportableKwh: 0, tariffCentsPerKwh: 8, buyCentsPerKwh: 8,
  gridDown: false, creditCents: 0 }`, `gridExportShare: 0.5`,
  `settlementDueDay: 365`.
- After `convert_field_to_energy` (solar, 1 acre, F-001): observation exposes
  the `sell_power_export` opportunity row.

## What works

- Once the power seam exists, every outage and export field is in the
  observation, so an agent can plan around an outage or the export tariff
  without re-reading status.
- The conversion quote (capital, annual revenue, payback) is surfaced before
  the field is converted.

## What is broken or missing for an agent

- **Observation hides the export tariff on a virgin farm.** The projection is
  guarded by `powerSeam === undefined ? null : {...}` at
  `src/farmbench/engine/observe-views.ts:4158`, so a fresh farm's
  `observation.infrastructure.power` is `null` — no tariff, no meter, no
  `exportGridDown`. An agent that only reads observation will not discover the
  8 c/kWh export tariff until it calls `get_power_status` or creates a power
  seam (buy a generator or report an outage). Low severity.
- **The `sell_power_export` opportunity points at the wrong tool.**
  `src/farmbench/engine/profit-opportunities.ts:355-360` sets
  `tool: 'settle_energy_contracts'` for the `sell_power_export` opportunity,
  even though the settlement tool is `sell_power_export` /
  `settle_power_export`. The row is also "available" as soon as an energy site
  exists, before the meter has any kWh, so it can lead an agent to a metering
  step rather than the settlement tool. Low severity.

## Fix

1. Emit a tariff-only constant (`exportTariffCentsPerKwh`, `exportGridDown:
   false`, `exportMeterKwh: 0`) in `projectInfrastructureView` even when the
   power seam is undefined, instead of returning `null`.
2. Point the `sell_power_export` opportunity at `sell_power_export` once
   `exportMeterKwh > 0`; otherwise keep the conversion/settlement hint as a
   separate row.

## Evidence class

`runtime-probed` (`probes/probe-net-metering.seed1.out`: `orientation`,
`openingPowerStatus`) plus `source-verified` (`observe.ts`,
`observe-views.ts`, `profit-opportunities.ts`).
