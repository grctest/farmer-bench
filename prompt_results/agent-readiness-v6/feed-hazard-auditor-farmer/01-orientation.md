# Stage 1 - Orientation

Goal: before feeding, the agent can see the active feed lot, its ration components, reserve quality, moisture, the wet-holding clock, the mycotoxin index and spoilage warnings. No runtime probe was run (source-only audit, no fixed seed); runtime behaviour is **not re-probed**.

## Trace

| Element | Exact source | Source-verified detail |
| --- | --- | --- |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#herdStatus` (entry order 130, domain `livestock`, phase `*`) | Publishes `reserves` from `reserveQualityReport` (`foundation.ts:392`), `feedQuality` (herd seam, `feedQualityFromValue`), `herdRationStatus` (`foundation.ts:407`), `bcsTrend`, withdrawal, care, housing/bunk, alerts. It does **not** publish the active `feedLot` id/components, lot moisture, wet-holding clock or mycotoxin index. |
| `manage_livestock action=inspect` | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (line 264) | Returns the whole `HerdState` including the `feedLot` and `feedQuality` seams (`feedLotId`, `components`, `rationId`, `phase`, `lastRationChange*`, `bunkCmPerHead`) when no animal scope is given. |
| `get_storage_status` | `src/farmbench/tools/registry/observability.ts#getStorageStatus` (order 1.4, observe, phase `*`, readOnly) | Per grain lot: `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected`, `equilibriumMoisturePct` (via `preSaleStorageRiskView`, `src/farmbench/engine/drying.ts#preSaleStorageRiskView`). The grain temperature is the lot's recorded `grainTemperatureC` or the labelled 25 C `provisional_assumption` - never air temperature. |
| `get_observation` | `src/farmbench/engine/observe.ts#buildObservation` (feed-hazard view, `observe.ts:511`) | Publishes `feedHazard.quarantinedLotIds`, an alert only when some lot is quarantined, and the enabling tool. No active-lot hazard, moisture or mycotoxin projection. |
| `get_welfare_report` | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (order 91) | Derived welfare index, BCS trend, mineral chart. It is not a feed-hazard read. |

## Evidence matrix

| Gate | Verdict | Evidence class | Exact symbol | Note |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified | `foundationToolEntries#get_herd_status`, `storageToolEntries`, `observeToolEntries#get_observation`, `livestockToolEntries#manage_livestock` | Each name registered once; `TOOL_BY_NAME` throws on duplicates. |
| Reachable | Pass | source-verified | `src/farmbench/tools/registry.ts#availableToolsForState` | All are phase `*` or `M/A/E`; `manage_livestock` needs `state.livestock.length > 0`, which the opening layer herd satisfies. |
| Executed | Pass (read) | source-verified | handler functions above | Pure reads; no state mutation. |
| Effective | Partial | source-verified | `herdStatus` vs `HerdDetailView` (`src/farmbench/engine/observe-views.ts#herdDetailView`) | Reserve quality and feed quality score are visible; active lot moisture/wet-holding/mycotoxin are only visible if the agent first learns the lot id from `inspect` and then queries `get_storage_status` per lot. `HerdDetailView` carries none of them (lines 3491-3524). |
| Observable | Partial | source-verified | `observe.ts:511` | No consolidated hazard warning; only quarantined lots alert. |
| Settled | N/A | - | - | Read-only stage. |
| Repeatable | Pass | source-verified | - | Same reads every phase. |

## Stage verdict

Orientation is **reachable by composition** (inspect -> storage status -> herd status) but not by one view. The agent can see the active lot, reserve quality, moisture, wet-holding, mycotoxin index and spoilage before feeding; the only missing piece is that none of it is joined to the herd record, and hazard warnings do not surface as alerts (F4, confirmed open).
