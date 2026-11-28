# Stage 2 — Cut timing (grain dry-down and moisture farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`harvest_field` on a mature, trafficable field uses humidity/calibrated dry-down, moisture-coupled loss, soybean shatter and grade; caller settings cannot replace persisted weather/lot truth.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `harvest_field` (`*`) | `field-work.ts#fieldWorkToolEntries` | source-verified |
| Humidity-aware field moisture | `harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct:136` | source-verified |
| Calibrated dry-down / shatter | `calibrated-weather.ts#calibratedDrydownRatePctPerDay:426` / `#soybeanShatterBushelsPerAcre:471` | source-verified |
| Moisture-coupled loss / grade | `harvest-moisture.ts#moistureCoupledHarvestLossPct:373`; `harvest.ts#harvestGrade:172` | source-verified |
| Completion | `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |

## Complete trace

- **Public tool/action & schema:** `harvest_field` (`*`, field-work) creates a harvest work order.
- **Registration & availability:** `field-work.ts#fieldWorkToolEntries`; gated by maturity/trafficability.
- **Handler:** `createHarvestWorkOrder` uses persisted weather for moisture; caller cannot set weather truth.
- **Engine mutation:** completion computes quantity, moisture, grade and value; creates one lot with integer quantity.
- **Scheduler/Night caller:** scheduler completes the order; `harvestToInventory` creates the lot.
- **Persisted state/invariants:** unique lot ID; quantity/moisture persisted.
- **Observation/alert:** `buildObservation` shows predicted harvest moisture/work windows.
- **Ledger/NAV settlement:** lot value posts via completion.
- **Exact source symbols:** `harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct/#moistureCoupledHarvestLossPct`, `calibrated-weather.ts#calibratedDrydownRatePctPerDay/#soybeanShatterBushelsPerAcre`, `harvest.ts#harvestGrade`.

**No finding.** Quantity/moisture/value are internally consistent from persisted truth.
