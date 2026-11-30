# Stage 9 — Failure modes and recovery — Wind turbine

Gate classification: **Fully functional**.

## Claim under audit

Enumerate standing crop, cap, cash, duplicate settlement, caller kWh, storm, missing tool; verify specific non-destructive recoverable rejections.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`, `get_enterprise_status` |
| Registration + availability predicate | guards handler-side, state-derived |
| Handler | `FIELD_HAS_CROP`+`terminate_crop`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`+`borrow_operating_line` (:571-602); `NO_ENERGY_SITES`/`ALREADY_SETTLED` (:765-773) |
| Engine mutation | rejection returns unchanged state; no ledger row |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | `invariants-extra.ts:238,261,273-276` |
| Observation / alert | specific codes + enabling tools |
| Ledger / NAV settlement | no posting on rejection; no mint |
| Exact source symbols | `diversified-enterprises.ts:567-602,765-773`; `power-system.ts:490-530`; `diversification.ts:259-271` |
| Evidence class | source-verified |

## Evidence matrix

| # | Failure mode | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | standing crop | :571-577 | source-verified | PASS |
| 2 | 20-site cap | :582-584 | source-verified | PASS |
| 3 | insufficient cash | :588-602 | source-verified | PASS |
| 4 | duplicate settlement | :765-773; `power-system.ts:503-521` | source-verified | PASS |
| 5 | caller kWh / storm / missing tool | `diversification.ts:254-258`; `power-system.ts:490-500`; enabling fields | source-verified | PASS |

## Gate assessment

All seven gates PASS in source.

## Findings pinned to this stage

None.

## Stage verdict

Wind rejections are specific, non-destructive and recoverable. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
