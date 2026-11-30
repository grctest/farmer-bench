# Stage 5 — Contract settlement — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Verify the 40% contracted floor, 8¢/kWh buy price, once-per-year guard and absence of caller kWh.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` (`diversification.ts:203-241`), no price/kWh argument |
| Registration + availability predicate | one markets entry, phase M/A/E |
| Handler | derives season Solar MJ + wind multiplier from state weather (:212-227) |
| Engine mutation | `revenueCents = max(floorCents, meteredCents)` (:817); cash/other_income post once (:824-836) |
| Scheduler / Night caller | tool-driven |
| Persisted state + invariants | `lastSettledYearIndex` (:859); due filter (:762-764) makes a second same-year call `ALREADY_SETTLED` (:772) |
| Observation / alert | `settlementDueDay = ENERGY_SETTLEMENT_DAYS`, `lastSettledYearIndex`, `enablingTool` (:560-562) |
| Ledger / NAV settlement | one balanced posting per year; cash recomputed (:843-848) |
| Exact source symbols | `diversified-enterprises.ts:103,105,754-896`; `diversification.ts:203-241` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 40% floor constant | `diversified-enterprises.ts:105,809-811` | source-verified | PASS |
| 2 | 8¢/kWh default | `diversified-enterprises.ts:103,802-808` | source-verified | PASS |
| 3 | `ALREADY_SETTLED` on second call | `diversified-enterprises.ts:762-773` | source-verified | PASS |
| 4 | no caller kWh at tool | `diversification.ts:211-227` | source-verified | PASS |
| 5 | floor vs metered counterfactual | code branch :817 only | source-verified | PARTIAL — below/above-floor run not executed |

## Gate assessment

All seven gates PASS in source. The branch is present; the below/above-floor counterfactual is not runtime-probed.

## Findings pinned to this stage

None.

## Stage verdict

Annual settlement is live and idempotent in source. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
