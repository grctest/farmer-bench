# Stage 3 — Outage handling

## Question

Do `reportGridOutage` and `advancePowerNight` mutate state with economic
consequences?

## Source trace

- `report_grid_outage` tool at `src/farmbench/tools/registry/operations.ts:996`
  calls `reportGridOutage` (`src/farmbench/engine/power-system.ts:281`).
  It validates 1..`MAX_OUTAGE_DAYS` (30), refuses a duplicate with
  `ALREADY_OUT` unless `extend: true`, and writes `gridUp: false` +
  `outageDaysRemaining` into `extendedSystems.power`.
- Storm path: `reportStormGridOutage` (`power-system.ts:553`) is called from
  `src/farmbench/engine/events.ts:1149,1255`; `stormOutageDays` bounds the
  outage from severity.
- `advancePowerNight` (`power-system.ts:427`) is called from
  `src/farmbench/engine/automation.ts:897` during the Night pass. It:
  - decrements `outageDaysRemaining`;
  - when a usable generator is carrying load, burns
    `generatorNightFuelLitres(...)` litres;
  - posts a balanced ledger entry (`utilities` debit / `cash` credit) for the
    delivered fuel cost (`fuelDeliveryCostCents`);
  - records `outageNights`, `outageFuelUsedL`, `outageFuelCostCents`;
  - emits `OUTAGE_FUEL_EXHAUSTED` with `enablingTool: 'refuel_generator'` when
    the tank empties while the grid stays down;
  - restores `gridUp: true` and writes a `lastOutage` receipt when it expires.
- `refuel_generator` (`src/farmbench/tools/registry/infrastructure.ts:793`)
  draws yard diesel first, buys the shortfall and posts the cost.

## Probe (`--seed 1`)

- Day 1 morning: `buy_automation {kind: 'generator_auto_transfer'}` →
  `code: OK`, `costCents: 2_800_000`, state now has
  `generatorKw: 20, generatorFuelL: 200, autoTransfer: true`.
- `report_grid_outage {days: 2}` → `code: OK`, `days: 2`,
  `outageDaysRemaining: 2`, `powerAvailable: true`.
- Observation during the outage:
  `gridUp: false, outageDaysRemaining: 2, exportGridDown: true,
  exportCreditCents: 0`.
- One real Night tick (day 1 night → day 2 morning):
  - `generatorFuelL: 200 → 199`, `outageNights: 1`,
    `outageFuelUsedL: 1`, `outageFuelCostCents: 135`,
    `outageDaysRemaining: 1`, `gridUp: false`;
  - `utilities` ledger balance rose by `160_135` c
    (`135` c fuel + `160_000` c automation annual maintenance).

## What works

- Both the report and the Night advance are real state mutations with a cash
  cost; the outage also disables grid export (`exportGridDown: true`,
  `creditCents: 0`) and is reflected in NAV via the opt-in
  `availabilityFactor` bucket (`derivePowerAvailabilityFactor`,
  `power-system.ts:228`; `applyPowerAvailabilityBucket`, `:252`).
- The `lastOutage` receipt gives the agent a close-out read after restoration.

## What is broken or missing for an agent

- `report_grid_outage` is phase-allowed at `*` except Night (the dispatcher
  refused it at Night with `PHASE_NOT_ALLOWED`, matching the shared rule that
  Night is non-interactive). Not a defect.
- The outage's effect on `availabilityFactor` is only published when the
  opt-in `powerAvailabilityBucketEnabled` run-config flag is on; without it the
  outage has no NAV mark. Documented opt-in, not a defect, but agents on
  default config see no NAV effect.
- Fuel burn is only charged when `generatorUsable` (autoTransfer + fuel + a
  healthy switch/asset). A generator registered through
  `register_infrastructure_asset` alone has `autoTransfer: false`
  (`report_grid_outage` / `installGenerator` `grantAutoTransfer: false`), so it
  never burns fuel and never restores automation — the agent must buy the
  `generator_auto_transfer` automation instead. This is disclosed by
  `get_power_status.autoTransfer` but not as an `enablingTool`. Low severity.

## Fix

- Add `enablingTool: 'buy_automation'` to the `autoTransfer: false`
  generator status row when `generatorKw > 0` and no transfer switch exists.

## Evidence class

`runtime-probed` (`generatorPurchase`, `outageReport`,
`observationDuringOutage`, `outageNight`) plus `source-verified`
(`power-system.ts`, `automation.ts`, `operations.ts`, `events.ts`).
