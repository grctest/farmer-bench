# Stage 5 — Timing

**Run record.** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks). All claims below are **source-verified** unless labelled otherwise.

**Stage verdict: Fully functional.** Work-window suitability, trafficability, forecast frost, calibrated dry-down/shatter, moisture-coupled loss and operator skill at completion are all live. Overrides are explicit and priced, and queued orders revalidate conditions at dispatch rather than completing on stale timing truth.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `harvest_field` admits `trafficOverride`, `frostOverride`/`frost_override`, `forecastMinC`/`forecast_min_c` (`registry/field-work.ts#661-664`); work-window read tool at `registry/work-windows.ts#48`; `get_crop_guide`/`get_field_status` expose maturity (`lat.md/tool-catalog.md`). | source-verified |
| Reachable | Pass | `closedWindowBlock` (`registry/field-work.ts#187-205`) refuses a closed window unless overridden; frost gate requires an explicit override and seeded forecast (`registry-work-order-harvest.ts#506-535`); caller `forecastMinC` cannot clear seeded frost risk. | source-verified |
| Executed | Pass | `workWindowGateForOrder` (`engine/work-windows.ts#340`) is re-applied at dispatch via `workWindowGateForDispatch` (`engine/scheduler/index.ts#598-609`, called #1821/#1923) with current `activeEvents` and `completedTick`; completion-time frost/moisture/skill effects run in `crop-completion-harvest.ts`. | source-verified |
| Effective | Pass | `moistureCoupledHarvestLossPct` (`harvest-moisture.ts#373-402`, live at `crop-completion-harvest.ts#807`): 0.4 pt/point wet, 0.5 pt/point dry-shatter, 0.3 pt/delay. `workerSkillFactor` (`workforce.ts#1190-1209`, live at `crop-completion-harvest.ts#1379`) reduces realized quality with skill/fatigue. Seeded dry-down via `estimateFieldHarvestMoisturePct` and calibrated `CALIBRATED_DRYDOWN` (`lat.md/crop-operations.md` §Valuation and moisture). | source-verified |
| Observable/recoverable | Pass | `workWindowAlerts` (`work-windows.ts#374`) emits smoke/lightning notices with `enablingTool`; `get_work_order_resume` / `get_action_capacity` show restart delays; frost gate returns `FROST_RISK` with `enablingTool: get_advice`. | source-verified |
| Settled/durable | Pass | Settled moisture, test weight, grade and delay/rain are written on the lot and in the harvest report (`crop-completion-harvest.ts#1441-1464,1470-1504`); NAV reads the persisted lot value. | source-verified |
| Repeatable/economical | Pass | Overrides are boolean and bounded; queued orders recheck current state; no caller-controlled weather/price can relax a gate. | source-verified |

## Complete trace

- **Public tool / action + schema.** `harvest_field` timing args (`field-work.ts#661-664`); `get_crop_guide`, `get_field_status`, `get_action_capacity`, `get_work_orders`, `get_work_order_resume`.
- **Registration / availability predicate.** `fieldWorkToolEntries#17` phase `'*'`; frost/window gates run both at creation (`closedWindowBlock`, `createHarvestWorkOrder` frost branch `registry-work-order-harvest.ts#506-535`) and at activation (`registry-work-orders.ts#1058-1106`).
- **Handler.** `createHarvestWorkOrder` derives `frostForecastMinC` from `forwardHarvestForecastMinC(seed, …)` (`registry-work-order-harvest.ts#208-228,519-527`) and persists accepted quality risk on `effectData`; `workWindowGateForDispatch` re-derives the gate at dispatch.
- **Engine mutation.** `assessWorkWindow`/`workWindowGateForOrder` (`work-windows.ts#189,340`), `isTrafficable` (`engine/soil.ts#684`), `frostHarvestGate` (`engine/weather.ts#1471`), `estimateFieldHarvestMoisturePct`/`moistureCoupledHarvestLossPct` (`harvest-moisture.ts#30,373`), `workerSkillFactor` (`workforce.ts#1190`), `calibratedDrydownRatePctPerDay`/`soybeanShatterBushelsPerAcre` (`calibrated-weather.ts`, per `lat.md/crop-operations.md`).
- **Scheduler / Night caller.** `engine/scheduler/index.ts#598-609` rechecks the window for every dispatch (#1821, #1923); stalled orders get `resumeAfterTick`/`autoResumeDecision` (`carry-over.ts#638`).
- **Persisted state / invariants.** `effectData.frostOverride`/accepted quality risk, `lot.moisturePct`/`testWeight`/`grade`/`harvestReport`, `extendedSystems.workWindow.today` (smoke/lightning/restart), worker fatigue/skill; combine/effect bound invariants in `invariants-foundation.ts#873-880`.
- **Observation / alert.** `workWindowAlerts`, `FROST_RISK`/`LIGHTNING_WINDOW`/`TRAFFICABILITY` codes with enabling tools, forecast read via `get_advice`/`get_advice` paid weather service.
- **Ledger / NAV settlement.** Moisture/grade change the lot's per-unit value and NAV; delay/rain drive forage factor (`foragePriceFactor`, `harvest.ts#565+`); no separate cash posting for timing itself.
- **Exact source symbols.** `assessWorkWindow`, `workWindowGate`, `workWindowGateForOrder`, `workWindowAlerts`, `workWindowGateForDispatch`, `isTrafficable`, `frostHarvestGate`, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `workerSkillFactor`, `forwardHarvestForecastMinC`.

**Not re-probed.** No timed harvest was dispatched; revalidation at dispatch is derived from the two live call sites in the scheduler loop, not from an observed queued-order run.
