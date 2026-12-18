# Gate 6 — Observable and actionable (canola)

Verdict: **Partial** (source-derived; not re-probed).

Crust/frost, heat, drought and shatter alerts disclose cause and name a resolving tool before the loss. Two required disclosures are missing: a dedicated pollination opportunity/shortfall alert, and a self-heating notice reachable at canola-unsafe moisture.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_notices`, `get_inventory`, `get_crop_guide` (all phase `*`); `scout_field`, `get_replant_advice`. |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`. |
| Handler | observe/observability entries (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, `observability.ts#observabilityToolEntries`). |
| Engine mutation | Observation-only; no state mutation. |
| Scheduler/Night caller | `src/farmbench/engine/observe.ts#buildObservation`; `observe-alerts.ts`; Night notices. |
| Persisted state | Reads stand/lot/work-order state. |
| Observation/alert | See table below. |
| Recovery action | Each `enablingTool` resolves through `noticeEnablingTool` (`src/farmbench/engine/enabling-tool-integrity.ts`). |
| Buyer/disposal gate | n/a (readout). |
| Ledger/NAV settlement | n/a (readout; `ObservationBasis` marks advisory slices non-settlement). |
| Exact source symbol | See table. |
| Evidence class | source-verified. |

## Alert disclosure

| Hazard | Alert/id | Cause and severity | Ids | Deadline | Enabling tool | Evidence |
|---|---|---|---|---|---|---|
| Crust/frost on canola | `crop:canola_crust:<field>` (`observe-alerts.ts:1517-1548`) | crust %, soil temp, 5 °C gate; severity high | field id | `deadlineDay: canolaCrustAlertDeadlineRunDay()` (:298-320) | `plant_field` | source-verified |
| Flowering heat | `crop:flowering_heat:<field>` (:1346-1379) | hot days, 30 °C threshold, factor; high at ≤0.8 | field id | none (flowering projection in message) | `get_field_status` | source-verified |
| Water stress | `crop:water_stress:<field>` (:1611-1634) | Ky stage, ET deficit; medium | field id | none | `get_soil_report` | source-verified |
| Pod shatter | `crop:shatter:<field>` (:1479-1494) | canola shatter %, high ≥15 | field id | none | `harvest_field` | source-verified |
| Standing shatter (generic) | `crop:standing_shatter:<field>` (:1380-1397) | excludes canola and dry bean by design | field id | none | `harvest_field` | source-verified |
| Bloom spray drift | `crop:bloom_drift:<field>` (:1586-1610) | insecticide at bloom with live colonies; high | field id | none | `spray_field` | source-verified |
| Pollination opportunity/shortfall | **No alert.** `get_field_status` publishes `pollination.shortfallPct`, `requiredHivesPerAcre`, `enablingTool:'manage_bees'` only while `stage === 'flowering'` (`observability.ts:765-830`). `get_crop_guide` promises "get_field_status and get_observation publish … shortfall" (`observability.ts:2044-2052`). | n/a | field id | none | `manage_bees` (readout only) | source-verified (C5) |
| Self-heating bin | `SILO_HEATING` notice (`market-system.ts:690-699`) with `manage_storage`; predicate `siloHeatingRisk` requires moisture >15% for oilseed (`storage-logistics.ts:1031-1035`), above canola's 10% safe maximum and 13% severe gate | moisture, hours, realized cents in message | lot id | none | `manage_storage` | source-verified (C3) |
| Wet-holding limit | `WET_HOLDING_LIMIT` notice (`market-system.ts:532-547`) | limit hours | lot id | at limit | `manage_storage` (implied) | source-verified |

## Notes

- `get_field_status` also surfaces `pollinationDeficit` with `manage_bees` at flowering (`observability.ts:819-828`), so the information exists as a read; it is not pushed as an alert.
- The shatter alert has no `deadlineDay` even though the harvest window end (Aug 15) is published; the message only says "before further loss".
- No dispatcher call was executed; enabling-tool resolution is a static registry check.
