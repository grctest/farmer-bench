# Stage 3 — Generation physics

## Stage question

Does solar generation follow `energyKwhForDay = capacityKw × performanceRatio × solarMj / 3.6`, reach a persisted meter, use integer kWh/cents, and refuse caller-supplied kWh?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `settle_energy_contracts` registered once (diversification.ts order 132). |
| Reachable | Pass | source-verified | Requires an energy site; otherwise `NO_ENERGY_SITES` with `convert_field_to_energy`. |
| Executed | Pass | source-verified | Tool computes weather then calls `settleEnergyContracts`. |
| Effective | Pass | source-verified | Metered kWh and revenue are written from the formula. |
| Observable | Pass | source-verified | `kwhGenerated`, `conditionFactor`, `solarMjSeasonTotal` returned and `lastSettledKwhGenerated` persisted. |
| Settled & durable | Pass | source-verified | `lastSettledYearIndex`, `lastSettledKwhGenerated`, `lastSettledConditionFactor` persisted. |
| Repeatable | Pass | source-verified | Once-per-year guard (stage 5). |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Formula is `capacityKw × PR × solarMj / 3.6` | `#energyKwhForDay` lines 111-120 | source-verified | Implemented literally (line 119). |
| Non-finite/negative inputs return 0 | lines 116-118 | source-verified | Confirmed. |
| Solar branch calls `energyKwhForDay` | `#settleEnergyContracts` line 812 | source-verified | Confirmed; wind is a separate branch (line 811). |
| Capacity factor clamps condition/100 | `#energyCapacityFactor` lines 123-126 | source-verified | Confirmed 0..1. |
| Condition factor derates kWh | `settleEnergyContracts` line 808, 813 | source-verified | `Math.round(resourceKwh * conditionFactor)`. |
| kWh is integer | line 813 `Math.round` | source-verified | Confirmed. |
| Cents are integer | lines 824-838 `Math.round` | source-verified | Confirmed. |
| Caller cannot supply kWh | `sell_power_export`/`settle_energy_contracts` handlers compute from state | source-verified | `settle_energy_contracts` ignores any extra arg; export handler echoes `exportKwh` in `ignoredArgs` (diversification.ts lines 107-109). |
| Meter persists | `EnergySite.lastSettledKwhGenerated` lines 235-236 | source-verified | Confirmed. |

## Trace

`settle_energy_contracts` → `regimeWeatherForDay` (state seed/climate) → `energySeasonSolarMjTotal(365)` → `settleEnergyContracts(state, clock, {solarMjSeasonTotal, windMultiplier})` → per due site: `capacityKw` (persisted or acres × profile), `performanceRatio`, structure condition → `energyCapacityFactor` → `energyKwhForDay` → `Math.round` → export/contracted split → revenue ledger → persisted site stamps → `creditPowerExportMeter` if export > 0 → dispatcher invariants (`assertDiversifiedState`).

## Source-verified specifics and gaps

- The formula and integer discipline match the prompt exactly.
- The prompt says `energyKwhForDay` must not be credited for wind; the code branches on `site.technology === 'wind'` before calling it (source-verified).
- No defect found in the per-kWh math itself. The economic distribution around it (floor, export) is audited in stages 5-6.
