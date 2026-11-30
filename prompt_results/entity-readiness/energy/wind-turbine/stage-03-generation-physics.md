# Stage 3 — Generation physics (wind) — Wind turbine

Gate classification: **Fully functional**.

## Claim under audit

Verify wind settlement uses `capacityKw × PR × 8760 × windMultiplier`, `energyKwhForDay` is solar-only, integer kWh/cents, and no caller kWh.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` (`diversification.ts:203-241`), no kWh/price argument |
| Registration + availability predicate | one markets entry, phase M/A/E |
| Handler | derives state weather, wind multiplier from `windResourceMultiplier(windSeasonMeanMs(...))` (:212-227) |
| Engine mutation | wind branch `capacityKw * performanceRatio * 8760 * seasonWindMultiplier` (:797-800); `kwhGenerated = Math.round(resourceKwh × conditionFactor)` (:801) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | `capacityKw`, `performanceRatio`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `lastSettledWindMultiplier` (:860-871); bounds `invariants-extra.ts:256-276` |
| Observation / alert | `conditionFactor` in status (:557) |
| Ledger / NAV settlement | `meteredCents = round(kwhGenerated × 8¢)` (:808) |
| Exact source symbols | `diversified-enterprises.ts#energyKwhForDay:108-117` (solar), wind branch :797-800, `#energyCapacityFactor:120-123` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | `× 8760 × windMultiplier` | `diversified-enterprises.ts:797-800` | source-verified | PASS |
| 2 | solar helper not called for wind | wind branch :798-800 uses no `energyKwhForDay` | source-verified | PASS |
| 3 | condition factor to meter | :796-801 | source-verified | PASS |
| 4 | integer kWh/cents; no caller kWh | :801,808; `diversification.ts:211-227` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. The prompt's warning that `energyKwhForDay` must remain solar-only is satisfied.

## Findings pinned to this stage

WI-03 (open, Low, stale path citation; confirms solar-only helper).

## Stage verdict

Wind generation physics is exact and solar helper is correctly excluded. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
