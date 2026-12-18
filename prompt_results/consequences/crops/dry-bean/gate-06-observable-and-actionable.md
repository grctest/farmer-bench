# Gate 6 — Observable and actionable

**Verdict: Partially functional.**

Dry-bean disease pressure, the fungicide window, pod shatter past the deadline, harvest moisture and bin-heating risk are all observable from persisted state, and most hints name a registered tool. Two required disclosures are incomplete: the wet-holding-limit notice carries no enabling tool, and the shatter/head-rot alerts carry no deadline while the shatter alert can point at a harvest the whole-field window will refuse. There is no pre-commit dryer-temperature warning or refusal at all.

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_storage_status`, `get_observation`, `get_crop_guide`, `get_zone_detail` (`src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`). |
| Registration/availability predicate | Phase `'*'` read-only tools in `availableToolsForState`; excluded from dry-run wrapping. |
| Handler | `getFieldStatus`, `getStorageStatus`, `buildObservation`. |
| Engine mutation | None (read-only). |
| Scheduler/Night caller | Alerts are built inside the agronomy/Night passes and projected by `src/farmbench/engine/observe.ts#buildObservation`; notices are written by `src/farmbench/engine/market-system.ts#createMarketSystem`. |
| Persisted state | `stand.infectionPressure`, `stand.leafWetnessHours`, `stand.predictedFloweringDay`, `stand.shatterPct`, lot moisture/hours/grade/heat share, notices. |
| Observation/alert | See the table below. |
| Recovery action | `spray_field`, `harvest_field`, `manage_storage` (`aerate`, `dry_batch`, `prep_bin`, `bait`), `sell_spot`. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | n/a (read path); the notices may cite a realized loss that Night posted. |
| Evidence class | source-verified. |

## Alert disclosure

| Alert | Where | Cause | Severity | Ids | Deadline | Enabling tool resolves? | Verdict |
|---|---|---|---|---|---|---|---|
| Head rot (`crop:head_rot`) | `src/farmbench/engine/observe-alerts.ts` | pressure % | medium/high | field id | **absent** | `spray_field` (registered) | Partial. |
| Spray window (`crop:spray_window:dry_bean:<field>`) | `src/farmbench/engine/pests.ts#cropSprayWindowAlert` | pressure vs action threshold | medium/high | field, crop, profile | `deadlineDay` present | `spray_field` | Works. |
| Pod shatter (`crop:bean_shatter`) | `src/farmbench/engine/observe-alerts.ts` | days past Oct 20, lb | high | field id | **absent** | `harvest_field`; refused after Oct 20 on an unzoned field (`OUTSIDE_HARVEST_WINDOW`) | Partial (F2/F7). |
| Wet holding limit (`WET_HOLDING_LIMIT`) | `src/farmbench/engine/market-system.ts` | hours at limit | notice | lot id | implicit limit | **no enablingTool field** | Partial. |
| Silo heating (`SILO_HEATING`) | `src/farmbench/engine/market-system.ts` | warm wet hours | notice + realized loss | lot id | n/a | `manage_storage` | Works for `bu` lots only. |
| Storage risk readout | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` via `get_storage_status` | moisture, hours, temp, heat share | status band | lot id | n/a | `manage_storage`/sale tools in the surrounding response | Works for all unit paths. |
| Harvest moisture / quality split | `src/farmbench/engine/observe-views.ts#harvestExplainView`, `get_field_status` | settled moisture, test weight, limiters | advisory block | field id | n/a | `harvest_field` | Partial: published at harvest readiness, and `pollinationPct` only for pollinated crops. |
| Dryer temperature | `src/farmbench/tools/registry/storage.ts#dryBatch` result | `maxDryingAirTempC`, `heatDamageShare`, `dryingTempC` | **after the batch only** | lot id | n/a | `manage_storage` | Not actionable in advance (F4). |

## Notes

- `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` rejects unknown hint names, and `src/farmbench/engine/observe-alerts.ts#resolveEnablingTool` maps legacy aliases, so a published hint that exists does resolve. The gap is missing hints, not phantom ones.
- No runtime probe was authorized; the alert fields above are read from the source objects.
