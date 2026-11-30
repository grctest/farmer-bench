# Stage 8 — Observation and alerts — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Verify status/observation disclose condition, capacity, floor, export share, due day and enabling tools.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status`, `get_power_status`, `get_observation` |
| Registration + availability predicate | provider-visible read-only tools in `diversification.ts` / `operations.ts` |
| Handler | `energyWeather` + `energySiteStatus` (:527-563); `energyExport` slice (`observe-views.ts:787-798`) |
| Engine mutation | none |
| Scheduler / Night caller | observation assembled per tick/day |
| Persisted state + invariants | read-only |
| Observation / alert | `solarMjToday` (:532 / `observe-views.ts:1620`), conditionFactor (:557), contractedFloorShare (:558), gridExportShare (:559), settlementDueDay (:560), `enablingTool` (:562, :538), `exportQuote` (`operations.ts:1040`) |
| Ledger / NAV settlement | n/a |
| Exact source symbols | `diversification.ts:527-563`; `observe-views.ts:787-798,1620`; `operations.ts:1001-1054` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | condition + capacity disclosed | `diversification.ts:544-557` | source-verified | PASS |
| 2 | floor + export share disclosed | `diversification.ts:558-559` | source-verified | PASS |
| 3 | settlement due day | `diversification.ts:560`; `operations.ts:1042` | source-verified | PASS |
| 4 | next enabling tools | `diversification.ts:538,562`; `operations.ts:1044` | source-verified | PASS |
| 5 | `solarMjToday` | `observe-views.ts:1620` | source-verified | PASS (SO-03: path drift only) |

## Gate assessment

All seven gates PASS in source. `get_power_status` tariff/share/due-day disclosure (prior F-PE-02) is now present.

## Findings pinned to this stage

SO-03 (open, Low, stale citation). The prior observation-mislabel finding (F-BG-01/F-PE-01) is resolved on current source.

## Stage verdict

Solar state is fully disclosed with actionable enabling tools. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
