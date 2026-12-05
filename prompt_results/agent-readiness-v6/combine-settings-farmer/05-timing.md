# Stage 5 — Timing

**Gate verdict: functional in source.** Work-window suitability, soil trafficability, forecast frost, calibrated drydown/shatter, moisture-coupled loss and operator skill all feed harvest booking or settlement from persisted state.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Work window | `assessWorkWindow` (`engine/work-windows.ts:189`), `workWindowGateForOrder` (`:340`), `workWindowAlerts` (`:374`); `harvest_field` refuses a closed window with `WORK_WINDOW_CLOSED` (`field-work.ts:627-635`) | source-verified |
| Trafficability | `isTrafficable` (`engine/soil.ts:677`); refusal `FIELD_NOT_TRAFFICABLE` unless `trafficOverride` (`registry-work-order-harvest.ts:178-180`, zoned `:663-665`) | source-verified |
| Frost | `frostHarvestGate` (`engine/weather.ts`) at `registry-work-order-harvest.ts:507-544`; `FROST_RISK` requires an explicit override, which stamps `frostRiskFlag` (`:579-597`) | source-verified |
| Moisture/drydown | `estimateCalibratedHarvestMoisturePct` (`harvest-moisture.ts:270`) from persisted weather history (`crop-completion.ts:634-665`); `CALIBRATED_DRYDOWN` (`calibrated-weather.ts:487`) | source-verified |
| Moisture-coupled loss | `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:373`) at `crop-completion-harvest.ts:573` | source-verified |
| Shatter | `soybeanShatterBushelsPerAcre` (`calibrated-weather.ts:558`) at `crop-completion-harvest.ts:591` | source-verified |
| Delay | `harvestDelayDays` and delay penalty (`crop-completion-harvest.ts:543`; `moistureCoupledHarvestLossPct` delay term) | source-verified |
| Operator skill | `workerSkillFactor` (`engine/workforce.ts:1121`) priced into harvest settlement (`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`) | source-verified |
| Revalidation | Queued orders re-check work windows and resume conditions in the scheduler (`engine/scheduler/carry-over.ts#resumeConditionsMet`/`autoResumeDecision`, `lat.md/scheduler.md#Carry-over and resume`) | source-verified |
| Observation | Work-window and frost alerts; field status predicted moisture | source-verified |
| Gate verdict | Functional in source | source-verified |

## Notes

- The zoned path does not carry `frostOverride`/`frostQualityRisk` into the effect (`registry-work-order-harvest.ts:752-757`), so a frost-gated zoned harvest that returns `OK`/`QUEUED` does not persist the quality-risk marker. This is part of the V32-01 dropped-argument family; the frost gate itself still refuses without an override.
- Caller `forecastMinC` is read (`:485-487`) but the gate prefers the seeded forecast when no caller value is given; the caller value is a documented override, not a free pass around `requiresOverride`.
