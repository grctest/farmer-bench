# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- Humidity is weather-derived and seeded: `weather.ts:467-498`.
- Storage air resolves only from weather and ignores overrides: `storage-logistics.ts:276-309`,
  `storage.ts:1232-1242`, `1258-1269`.
- Equilibrium and moisture approach: `drying.ts:809-846`, used by `aerateGrainLot` (`:1751-1764`).
- Fan cost posting: `drying.ts:1765-1777`, rate `storage.ts:147`.
- Drying estimate and fuel: `drying.ts:144-193`, `651-670`; free without dryer `storage.ts:998-999`.
- Heat damage and settlement: `drying.ts:1509-1539`, `storage.ts:968-981`.

## What was not verified

- A full 365-day profit outcome.
- Whether the equilibrium formula matches a calibrated EMC curve (documented provisional).
- Runtime fan/fuel economics under a particular seed.

## Queries used

- grep `aerationEquilibriumMoisturePct|aeratedMoisturePct|heatDamageShare|relativeHumidityForDay|binEntryAllowed|recordBinEntry|binDustFireRisk|BIN_DUST_FIRE_LOSS`.
- grep `export function storageAirForDay`; grep `storageAirForDay|storageWeather|AERATION_FAN_COST_CENTS_PER_HOUR`.
- Read `drying.ts:130-259`, `:450-579`, `:640-805`, `:800-999`, `:1380-1539`, `:1720-1809`,
  `weather.ts:440-499`, `storage-logistics.ts:265-344`, `storage.ts:205-234`, `:695-732`,
  `:930-999`, `:1200-1269`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 2 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Verdict: **Partially functional**.

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified, no runtime):

- F-52-M1: free dryer fuel confirmed at `storage.ts:998-999` and the duplicated
  `storage.ts:1101-1102`; `dryerIsServiced(undefined) === true` (`storage.ts:395-401`) so the
  no-dryer path is intentionally reachable.
- F-52-L1: `aerateGrainLot` caller air interface confirmed (`drying.ts:1703-1710`, default RH 50 at
  `:1751`); the only caller sanitizes (`storage.ts:1232-1242`) via `storageAirForDay`
  (`storage-logistics.ts:276-309`).
- NEW-01: `planDryerBatch` is called without options at every site (`storage.ts:898`,
  `automation-effects.ts:467`, `infrastructure-assets.ts:2442`); `dryGrainLot` without
  `dryingTempC` (`storage.ts:950`, `:1076`); `dryingHeatShare` uses the generic 60 C onset
  (`infrastructure.ts:99-109`, `drying.ts:1517-1522`).
- NEW-02: partial heat value uses `plan.acceptedBu` while merged quantity uses
  `partial.lot.quantity` (`storage.ts:1142-1164`).

Not re-verified: equilibrium-curve calibration against an EMC table, and 365-day fan/fuel
economics (runtime not re-probed; fixed setup would be seed 42, current ruleset, "standard
diversified farm", 365 days).

Queries used: `persistedDryer|fuelCostCents|dryerFuelCostCents` in `storage.ts`;
`export function dryerBatchFuelGallons|aerateGrainLot|aerationEquilibriumMoisturePct|aeratedMoisturePct|heatDamageShare|estimateDrying`
in `drying.ts`; `planDryerBatch\(` and `dryGrainLot\(` across `src/farmbench`; `cropHeatDamageShare|maxDryingAirTempCForCrop`.

Evidence classes: 4 source-verified (2 confirmed, 2 new); 0 committed-artifact; 0 runtime-probed;
0 historical.
