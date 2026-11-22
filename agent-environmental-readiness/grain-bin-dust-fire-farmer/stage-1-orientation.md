# Stage 1 — Orientation

The agent's first task is to see bin moisture, temperature, dust-fire score, and spoilage state before it decides whether to enter a bin or move grain. The raw lot facts are partly visible — `get_inventory` returns full inventory rows and Night notices carry the grain-safety events — but there is **no pre-entry risk readout and no bin-temperature/humidity signal anywhere on the read surface**, so the agent cannot tell that a dust-fire or mycotoxin event has materialised until after it commits a mutating `bin_entry` call.

## What works

- `get_inventory` (`src/farmbench/tools/registry/observe.ts:333-357`) returns the full `state.inventory` rows with no projection (`optionalPage` at `registry/observe.ts:70-105` returns the raw array when no cursor/limit is given), so an agent can read each lot's `moisturePct`, `grade`, `valueCents`, `quantity`, `storageStructureId`, `wetHoldingHours` and `wetHoldingLimitHours` directly. This is the only place the persona can see grain moisture. [[lat.md/tool-catalog#Observation and memory]]
- `get_field_status` / `get_fields` expose `soilWaterMm` and `soilTemperatureC` through `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`), registered in `observabilityToolEntries`. These are *soil*, not grain, readings but they ground the hot/humid context. [[lat.md/crops#Soil]]
- `buildObservation` publishes the tail of `state.notices` (`observe.ts:1006-1021`, `MAX_OBSERVED_NOTICES`), so the Night-generated `WET_HOLDING_LIMIT` (`market-system.ts:168-183`), `SILO_HEATING` (`market-system.ts:248-263`) and `BIN_DUST_FIRE_LOSS` (`bin-entry.ts:116-129`) notices do reach the agent's briefing as text with date resolution. [[lat.md/tools#Observations]]
- `get_safety_status` (`registry/observe.ts:1149-1179`) returns `hazards` (`state.safety.incidents`), required certifications, worker coverage and five recent safety/regulatory notices, so a denied bin entry's `SAFETY_INCIDENT` is countable.
- `manage_storage action=estimate` returns a `wetHoldingWindow` (status/minSafeHours/maxSafeHours/temperatureRangeC) when the caller supplies `cropId`, `moisturePct` and `temperatureC` and a grain-handling profile covers them (`registry/storage.ts:853-877,973-1026`). This is a real catalog-backed read of safe holding time.

## What is broken or missing for an AI agent

- **No bin risk, temperature, or humidity observation.** `FieldObservation` (`observe.ts:173-190`) has only field-level soil water/temperature/GDD/trafficability; there is no `BinObservation`, no `dustFireRiskIndex`, no `mycotoxinRiskIndex`, no grain temperature and no humidity field. Lots carry no temperature probe at all — the Night tick hardcodes `PROVISIONAL_WARM_GRAIN_TEMP_C = 25` (`market-system.ts:198-200`) and both sale paths hardcode 20 °C (`registry/markets.ts:428-432`, `registry/logistics.ts:711-715`). The persona's "hot humid" lens is not directly observable.
- **The only risk readout is inside a mutation.** `binDustFireRisk` (`bin-entry.ts:36-46`) is computed by the `bin_entry` tool (`operations.ts:484-488`), which simultaneously records the entry and may debit the lot. There is no read-only `get_bin_risk` tool, so a cautious agent must either guess or pay the consequence to learn the score. [[lat.md/environmental-systems#Worker safety]]
- **Grain-safety notices carry no enabling tool.** `noticeEnablingTool` (`observe.ts:2165-2179`) maps only `AUTOMATION_EXECUTED`, `OVERDUE_ORDER`/`CROP_SETTLEMENT_FAILED`, `MACHINE_BREAKDOWN` and `ELEVATOR_REJECTED`; `BIN_DUST_FIRE_LOSS`, `SILO_HEATING` and `WET_HOLDING_LIMIT` fall through to `undefined`, so the briefing tells the agent *what* happened but not which tool to call.
- **`get_safety_status` hides the loss notice.** Its `recentNotices` filter keeps only `SAFETY_INCIDENT`, `ROAD_RESTRICTED`, `LABEL_VIOLATION`, `REGULATORY_BLOCK` (`registry/observe.ts:1168-1176`), so the `BIN_DUST_FIRE_LOSS` notice — the exact proof that dust-fire loss occurred — is excluded from the safety tool even though it appears in the general observation notices.
- **No spoilage projection.** `wetBinSpoilageBu` (`drying.ts:133-160`) and `mycotoxinRiskIndex` (`drying.ts:411-431`) are not surfaced by any read tool, so the agent cannot compare "dry now" against "hold and lose" before acting. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

1. Add a read-only `get_bin_safety_status` tool that, per lot with a `storageStructureId`, returns `binDustFireRisk(lot, grainTemperatureC)`, `mycotoxinRiskIndex(...)`, `wetHoldingHours`/`wetHoldingLimitHours`, `moisturePct`, `grade`, and the structure's last-prep date; source the temperature from a new bin state field (or the current weather + `aerationEquilibriumMoisturePct`, `drying.ts:371-386`) rather than a hardcoded 20/25 °C.
2. Extend `buildObservation`'s alert assembly (`observe.ts` near the domain alert sources) with a `grainSafetyAlerts()` source reading `siloHeatingRiskLots` (`storage-logistics.ts:328-351`) and the risk helpers, each carrying `enablingTool: 'bin_entry'` or `'manage_storage'`.
3. Add `BIN_DUST_FIRE_LOSS`, `SILO_HEATING`, `WET_HOLDING_LIMIT` cases to `noticeEnablingTool` (`observe.ts:2165-2179`) and include `BIN_DUST_FIRE_LOSS` in `get_safety_status`'s notice filter (`registry/observe.ts:1168-1176`).

## Evidence

Source-verified: `registry/observe.ts:70-105,333-357,1149-1179`; `observe.ts:173-190,1006-1021,2165-2179`; `registry/storage.ts:853-877,973-1026`; `operations.ts:484-488`; `bin-entry.ts:36-46,116-129`; `market-system.ts:168-183,198-200,248-263`; `drying.ts:133-160,371-386,411-431`; `storage-logistics.ts:328-351`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
