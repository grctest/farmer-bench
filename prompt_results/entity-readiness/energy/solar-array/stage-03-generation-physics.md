# Stage 3 — Generation physics — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Verify `energyKwhForDay = capacityKw × PR × solarMj / 3.6`, `energyCapacityFactor = clamp(condition/100,0,1)`, integer kWh/cents, and no caller-supplied kWh at settlement.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` (`diversification.ts:203-241`) takes no kWh/price argument |
| Registration + availability predicate | single markets entry, phase M/A/E |
| Handler | `diversification.ts:211-227` derives weather from state, calls `settleEnergyContracts` |
| Engine mutation | `resourceKwh = energyKwhForDay(seasonSolarMj, capacityKw, PR)` (:800); `kwhGenerated = Math.round(resourceKwh × conditionFactor)` (:801) |
| Scheduler / Night caller | tool-driven; no Night generation for solar |
| Persisted state + invariants | `capacityKw`, `performanceRatio`, `lastSettledKwhGenerated`, `lastSettledConditionFactor` (:860-871); invariant bounds on settled fields (`invariants-extra.ts:256-276`) |
| Observation / alert | `conditionFactor` in `energySiteStatus` (`diversification.ts:557`) |
| Ledger / NAV settlement | `meteredCents = Math.round(kwhGenerated × buyCentsPerKwh)` (:808) |
| Exact source symbols | `diversified-enterprises.ts#energyKwhForDay:108-117`, `#energyCapacityFactor:120-123`, settlement :788-818 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | `/3.6` conversion | `diversified-enterprises.ts:116` | source-verified | PASS |
| 2 | clamp(condition/100,0,1) | `diversified-enterprises.ts:120-123` | source-verified | PASS |
| 3 | integer kWh and cents | `diversified-enterprises.ts:801,808` | source-verified | PASS |
| 4 | no caller kWh at tool | `diversification.ts:211-227` | source-verified | PASS |
| 5 | condition factor reaches settlement | `diversified-enterprises.ts:796-801` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. (The engine `settleEnergyContracts` accepts an internal `prices` override, but the public tool does not forward any price argument.)

## Findings pinned to this stage

None.

## Stage verdict

Generation math is exact and caller-proof at the tool boundary. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
