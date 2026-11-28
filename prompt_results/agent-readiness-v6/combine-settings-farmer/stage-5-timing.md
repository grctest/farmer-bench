# Stage 5 — Timing (combine-settings farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Work-window suitability, trafficability, frost, calibrated dry-down/shatter, moisture-coupled loss and operator skill are sourced from persisted weather/operator state; overrides are explicit and queued orders revalidate conditions.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Work windows | `work-windows.ts#assessWorkWindow:122` / `#workWindowAlerts:221` | source-verified |
| Trafficability | `soil.ts#isTrafficable:630` | source-verified |
| Moisture / dry-down | `harvest-moisture.ts#estimateFieldHarvestMoisturePct` / `#moistureCoupledHarvestLossPct:373`; `calibrated-weather.ts` | source-verified |
| Operator skill | `workforce.ts#workerSkillFactor:1114` | source-verified |

## Complete trace

- **Public tool/action & schema:** `harvest_field` accepts explicit `trafficOverride`/`frostOverride` flags.
- **Registration & availability:** `field-work.ts#fieldWorkToolEntries`, `phase:'*'`.
- **Handler:** reads persisted weather/soil/operator state at creation and revalidates at activation.
- **Engine mutation:** completion applies moisture-coupled loss and skill factor.
- **Scheduler/Night caller:** scheduler revalidates queued orders before activation.
- **Persisted state/invariants:** no stale timing truth consumed at completion.
- **Observation/alert:** `workWindowAlerts` and forecast disclosures.
- **Ledger/NAV settlement:** timing effects reach yield/value at completion.
- **Exact source symbols:** `work-windows.ts#assessWorkWindow/#workWindowAlerts`, `harvest-moisture.ts#moistureCoupledHarvestLossPct`, `workforce.ts#workerSkillFactor`.

**No finding.**
