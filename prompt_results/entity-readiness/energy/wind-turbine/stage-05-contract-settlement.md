# Stage 5 — Contract settlement — Wind turbine

Gate classification: **Fully functional**.

## Claim under audit

Verify 40% floor, 8¢/kWh, once-per-year guard, no caller kWh.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` (`diversification.ts:203-241`), no price/kWh argument |
| Registration + availability predicate | one markets entry, phase M/A/E |
| Handler | state weather + wind multiplier (:212-227) |
| Engine mutation | `revenue = max(floor, metered)` (:817); cash/other_income post once (:824-836) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | `lastSettledYearIndex` (:859); second same-year call `ALREADY_SETTLED` (:765-773) |
| Observation / alert | due day + last settled year + enabling tool (:560-562) |
| Ledger / NAV settlement | one balanced posting/year |
| Exact source symbols | `diversified-enterprises.ts:103,105,754-896` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 40% floor | :105,809-811 | source-verified | PASS |
| 2 | 8¢/kWh | :103,802-808 | source-verified | PASS |
| 3 | `ALREADY_SETTLED` | :762-773 | source-verified | PASS |
| 4 | no caller kWh | `diversification.ts:211-227` | source-verified | PASS |
| 5 | below/above-floor counterfactual | code branch :817 only | source-verified | PARTIAL — not executed |

## Gate assessment

All seven gates PASS in source; counterfactual not runtime-probed.

## Findings pinned to this stage

None.

## Stage verdict

Wind annual settlement is live and idempotent. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
