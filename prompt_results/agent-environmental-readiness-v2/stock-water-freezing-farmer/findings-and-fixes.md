# Findings and fixes - stock water freezing

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Rotation temperature falls back to 10 C and frozen-water alerts are reactive

- Evidence: `src/farmbench/tools/registry/housing.ts#paddockTMinC` returns
  `... ?? 10` (line 83) when no run context is available, and
  `checkRotation` uses it; `src/farmbench/engine/water-operations.ts#waterOpsAlerts`
  emits a frozen-trough alert only from a recorded `checkStockWater` round, and
  the herd frozen-water alert reads a stamped `frozenFraction`.
- Impact: a direct or scripted rotation can graze a frozen paddock (10 C means no
  freeze), and the agent is not warned before the freeze night. The prompt's
  caveat records both.
- Fix: require a real seed/temperature (fail closed with a `WEATHER_UNAVAILABLE`
  code) and add a Night forecast check: next-day tMin below 0 C plus an unheated
  herd trough => proactive alert naming `manage_water_ops`.

## Medium

### M1. Trough heaters are free to operate

- Evidence: `installTroughHeater` charges only the installation cost; no power,
  upkeep or failure term exists, and power outages do not stop a heater.
- Fix: tie heater operation to `powerAvailable` (or charge a small daily energy cost in the water-ops Night pass) and add a maintenance/wear record.

## Low

### L1. Water-share threshold is not used by rotation

- Evidence: `rotationGate` takes a `waterHeated` boolean, not the `paddockWaterShare` value.
- Fix: gate on a minimum drinkable share.

### L2. Freeze curve breakpoints are unpublished

- Evidence: `waterFreezeFraction` piecewise constants are engine-internal.
- Fix: publish them in the herd guide.

### L3. Heated-trough cap is global and blind

- Evidence: 16 records with no expected-loss ranking.
- Fix: rank by herd value x remaining freeze days in the refusal message.

## Checked and working

- `waterFreezeFraction` is one bounded authority used by reserves, rations, paddocks and reports.
- `reserveQualityReport`, thirst tiers and mortality consume the frozen share.
- `installTroughHeater` is a real, priced, persisted action and `effectiveWaterHeated` is shared.
- Rotation derives its temperature from state in normal tool calls and ignores caller tMinC.
