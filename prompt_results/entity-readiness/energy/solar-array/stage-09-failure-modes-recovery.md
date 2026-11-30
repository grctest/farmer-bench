# Stage 9 — Failure modes and recovery — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Enumerate standing crop, 20-site cap, insufficient cash, duplicate settlement, caller kWh, storm damage and missing enabling tool; verify specific, non-destructive, recoverable rejections.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`, `get_enterprise_status` |
| Registration + availability predicate | guards are handler-side and state-derived |
| Handler | `convertFieldToEnergy` returns `FIELD_HAS_CROP`+`terminate_crop`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`+`borrow_operating_line` (:571-602); settlement returns `NO_ENERGY_SITES`, `ALREADY_SETTLED` (:765-773) |
| Engine mutation | all rejection paths return the unchanged `state` and post no ledger row |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | bounds at `invariants-extra.ts:238,261,273-276` |
| Observation / alert | each rejection carries a specific `code` plus `enablingTool` |
| Ledger / NAV settlement | no posting on rejection; no cash mint |
| Exact source symbols | `diversified-enterprises.ts:567-602,765-773`; `power-system.ts:490-530`; `diversification.ts:259-271` |
| Evidence class | source-verified |

## Evidence matrix

| # | Failure mode | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | standing crop | `diversified-enterprises.ts:571-577` | source-verified | PASS |
| 2 | 20-site cap | `diversified-enterprises.ts:582-584` | source-verified | PASS |
| 3 | insufficient cash | `diversified-enterprises.ts:588-602` | source-verified | PASS |
| 4 | duplicate settlement | `diversified-enterprises.ts:765-773`; `power-system.ts:503-521` | source-verified | PASS |
| 5 | caller kWh / storm / missing tool | `diversification.ts:254-258`; `power-system.ts:490-500`; enabling-tool fields throughout | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. Non-destructiveness is established by the unchanged-state rejection returns; no execution probe was run.

## Findings pinned to this stage

None.

## Stage verdict

Rejections are specific, non-destructive and carry recovery tools. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
