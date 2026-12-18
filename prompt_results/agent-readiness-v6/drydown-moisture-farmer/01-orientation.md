# Stage 1 — Orientation (predicted field moisture, lot risk, inventory, forecast)

Verdict: **Fully functional (with two disclosure gaps carried as findings F-05/F-06).**

Audit context: seed not re-probed · `realism_v1` · canonical default opening · 365-day / 1,460-tick horizon · evidence class **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `tools/registry/observability.ts#getStorageStatus` (order 1.4, `get_storage_status`, `observe`, phase `'*'`, `readOnly: true`); `observability.ts#getFieldStatus` (1.5, `get_field_status`, `'*'`); `observe.ts#observeToolEntries` → `get_inventory` (order 2, phase `'*'`, `readOnly: true`, closed schema cursor/limit 1–200) and `get_weather_forecast` (order 5, phase `'*'`); `quotes.ts#getFieldHarvestOutlook` (`get_field_harvest_outlook`, `'*'`, read-only) | source-verified |
| Reachable | Pass | All four are `phase: '*'`; no domain/prerequisite/state gate; `availableToolsForState` admits them in every phase (`tools/registry.ts#availableToolsForState`, `isAgentAdmitted`). | source-verified |
| Executed | Pass | Read-only projections through `invoke` → dispatcher `invokeToolCore` (`runner/dispatcher.ts#invokeToolCore`), no mutation. | source-verified |
| Effective | Partial | Lot moisture, wet-holding hours, `mycotoxinRiskIndex`, `siloHeatingRisk`, `equilibriumMoisturePct`, `grainTemperatureC` + `grainTemperatureSource` are distinguishable (`observability.ts:277–301,370–388`). Field predicted moisture is reported by `get_field_status` (`quotes.ts#getFieldHarvestOutlook`, `observability.ts#predictedHarvestMoistureFor`). **Gap:** `get_field_harvest_outlook` passes `relativeHumidityPct: weatherDays.map(() => undefined)` (`quotes.ts:1145`), so the humidity-aware drydown path is inactive there (F-05). `get_storage_status` equilibrium uses `dailyWeather(seed, day)` while the aeration fan uses `weatherForRunDay({seed, climate, yearIndex, day})` (F-06). | source-verified |
| Observable/recoverable | Pass | `get_storage_status` emits `UNKNOWN_LOT` for a bad id, echoes `grainTemperatureC` in `ignoredArgs`, labels the 25 C warm-grain assumption `provisional_assumption`, and exposes `intakeRules` via `storageIntakeRuleReadout`. | source-verified |
| Settled/durable | Pass (n/a) | Reads only; no ledger or NAV write. | source-verified |
| Repeatable/economical | Pass | Deterministic seeded reads; no state touched. | source-verified |

## Complete trace

- **Public tool/action + schema.** `get_field_status` (observe, `*`, read-only, description names `field_ids[]`, `include_zones`, paging); `get_storage_status` (observe, `*`, read-only, `lotId`/`lot_id`, `grainTemperatureC` ignored); `get_inventory` (observe, `*`, read-only, `{cursor, limit:1..200}` closed schema); `get_weather_forecast` (observe, `*`, p10/p50/p90 bands); `get_field_harvest_outlook` (observe, `*`, read-only, field id + `maturityMoisturePct` default 30).
- **Registration/availability.** `tools/registry.ts#TOOL_REGISTRY` assembles domain entries by fractional `order` and asserts unique names (`TOOL_BY_NAME`, line 908–917); `providerVisibleTools`/`exportToolSchemas` use the same `isAgentAdmitted` filter. All five are admitted with no `available`/`prerequisite` gate.
- **Handler.** `getStorageStatus` resolves air via `dailyWeather` (line 257), computes `equilibriumMoisturePct = aerationEquilibriumMoisturePct(airTemperatureC, relativeHumidityPct)` (line 267), and per-lot `preSaleStorageRiskView([lot], grainTemperatureC, storageSensitive)` (line 289). `getFieldHarvestOutlook` builds 7 field-resolved days with `weatherForField` and calls `estimateCalibratedHarvestMoisturePct` (line 1132).
- **Engine mutation.** None (read-only). `estimateCalibratedHarvestMoisturePct` (`engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`) is pure.
- **Scheduler/Night caller.** None on the read path; the same helpers are called by Night/settlement elsewhere (see stages 2/5).
- **Persisted state/invariants.** Reads `state.inventory[].moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grainTemperatureC`, `storageQuality`, `donRiskPct`, `coStoredMateRiskIndexes` and `state.climate`; invariants on lot clocks are in `engine/state/invariants.ts#assertStorageAssignments` (lines 810–864).
- **Observation/alert.** `get_storage_status` publishes `mycotoxinSampleGradeThreshold = SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50), `provisionalGrainTemperatureC = 25`, `grainTemperatureBasis`, `intakeRules`, and root/flower holding-window alerts (`ROOT_HOLDING_WINDOW_EXCEEDED`).
- **Ledger/NAV settlement.** None (read-only). `engine/scoring.ts#computeNav` sums `lot.valueCents` for inventory NAV but the read itself posts nothing.
- **Exact source symbols.** `observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C`, `storage.ts#storageIntakeRuleReadout`, `drying.ts#aerationEquilibriumMoisturePct`, `harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`, `weather.ts#weatherForRunDay`/`weatherForStateRead`, `w3-read-tools.ts#predictedHarvestMoistureFor`.

## Notes

- No runtime probe was run; this stage's status is source-derived. The committed e2e spec `ux_playwright/specs/scenario-prompts/31-drydown-moisture-farmer.e2e.ts` asserts only that `get_field_status`/`get_storage_status` are advertised, read-only and `'*'` (lines 59–67) — a **committed-artifact** baseline, not proof of today's behavior.
- Field moisture, lot moisture, equilibrium moisture and the safe-storage target are distinct fields in source, but only the first three are published with the fidelity the persona needs; the outlook's RH-blindness and the storage/fan weather mismatch are carried as F-05 and F-07.
