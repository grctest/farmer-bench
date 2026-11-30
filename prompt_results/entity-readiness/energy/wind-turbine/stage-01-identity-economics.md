# Stage 1 — Identity and economics — Wind turbine

Gate classification: **Fully functional**.

## Claim under audit

Verify `wind` is a bounded, catalog-backed field-converted site with state-derived readouts.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status`, `get_power_status`; `convert_field_to_energy` schema with `technology` enum from `ENERGY_TECHNOLOGIES` |
| Registration + availability predicate | one entry each, provider-visible |
| Handler | `diversification.ts:497-615` builds `energyEconomics`/`energySiteStatus` |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | site count ≤ 20 (`invariants-extra.ts:238`) |
| Observation / alert | `energySiteStatus`, `energyWeather`, enabling tool disclosed |
| Ledger / NAV settlement | constants feed payback/NAV readouts (:517-525) |
| Exact source symbols | `diversified-enterprises.ts:77,88,99,255`; `diversification.ts:517-563` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | `wind` in technology union | `diversified-enterprises.ts:77` | source-verified | PASS |
| 2 | 1,400,000/160,000 ¢/acre | `diversified-enterprises.ts:88` | source-verified | PASS |
| 3 | 6 kW/acre, PR 0.35 | `diversified-enterprises.ts:99` | source-verified | PASS |
| 4 | cap 20 | `diversified-enterprises.ts:255`; `invariants-extra.ts:238` | source-verified | PASS |
| 5 | status state-derived | `diversification.ts:517-563` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. No runtime probe.

## Findings pinned to this stage

None.

## Stage verdict

`wind` identity, economics and caps are live. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
