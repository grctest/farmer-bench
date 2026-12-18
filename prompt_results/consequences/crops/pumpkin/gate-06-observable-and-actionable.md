# Gate 6 — Observable and actionable (pumpkin)

Verdict: **Partially functional** (source-verified; not re-probed).

Most pumpkin hazards are disclosed with cause, severity, ids and an enabling tool before irreversible loss. Three required disclosures are weak or missing: the frost alert reads a different weather path than settlement, there is no lot-level holding-temperature alert, and a planted pumpkin has no harvest-window deadline.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `get_observation`, `get_fields`, `get_field_status`, `get_inventory`, `manage_storage action=estimate`, `get_market_channels`, `get_notices`, `get_work_orders`. All read-only, phase `*`. |
| Registration/availability predicate | `registry.ts#availableToolsForState`; observe/observability entries have no prerequisite. |
| Handler | `tools/registry/observe.ts#observeToolEntries`; `tools/registry/observability.ts#observabilityToolEntries`.
| Engine mutation | None (read-only). The projection is built by `engine/observe.ts#buildObservation`. |
| Scheduler/Night caller | `observe-views.ts:5089` folds `environmentalReadinessAlerts`; `observe.ts:4413` folds `fieldDecisionProjection` per field; the storage slice is built in `observe-views-slices.ts`. |
| Persisted state (read) | Stand stage/GDD/`frostDamagePct`/`qualityHistory`, lot `storageQuality`, `fieldHistory`, `apiaryContracts`, `signedSpecialtyContracts`, `scheduled` delivery rows. |
| Observation/alert | See table below. |
| Recovery action | Each alert names its tool: `plant_field`, `harvest_field`, `hold_produce`, `process_harvest_lot`, `manage_bees`, `spray_field`, `settle_specialty_contract`, `get_field_status`. |
| Buyer/disposal gate | Not applicable (read-only); deadline rows point at the buyer/settlement tool. |
| Ledger/NAV settlement | None (advisory rows are labelled `advisory-projection` / `settlementInput: false`). |
| Exact source symbols | `engine/observe-alerts.ts#fieldDecisionProjection` (pollination 4051-4064; frost 1564-1584; handling 1549-1562; bloom drift 1586-1609); `#environmentalReadinessAlerts` (1167-1190); `tools/work-order-planning.ts#plantingWindowDeadlines` (305-330), `#outsideCatalogWindowWarning` (266-289); `engine/observe-views-slices.ts` produce rows (167-246); `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`. |
| Evidence class | source-verified |

## Disclosure matrix

| Hazard | Earliest actionable disclosure | Fields | Enabling tool resolves? | Verdict |
|---|---|---|---|---|
| Planting deadline | `plantingWindowDeadlines` (unplanted field, pending order excluded) | field/crop, due day, days until | `plant_field` | Live |
| Soil temperature | `cold_seedbed:<t>C` warning in the plant result; `COLD_SEEDBED_ZERO_YIELD` refusal | soil temp, min germination temp | `plant_field` | Live at booking only |
| Catalog planting window | `outside_catalog_window:plant:…` warning | day, catalog window, late tiers | `get_replant_advice` suffix | Live at booking only |
| Frost before harvest | `crop:pumpkin_frost:<fieldId>` when injury ≥ 10 % | injury %, freezing nights, field id | `harvest_field` | **Weather seed is wrong** (F-09) |
| Frost at harvest booking | `FROST_RISK` result with override path | forecast min, quality risk | `harvest_field` | Live |
| Pollination deficit | Field decision `pollination{ factor, shortfallPct, requiredHivesPerAcre, bloomSprayHiveRisk }` | factor/shortfall | `manage_bees` when < 1 or bloom risk | Live (prior finding resolved) |
| Bloom-spray bee hazard | Pre-spray `POLLINATOR_ADJACENCY` warning; post-spray `crop:bloom_drift` alert | contracts named | `manage_bees`, `spray_field` | Live, but post-spray alert is after the fact |
| Bruise/handling risk | `crop:handling_risk` on a stony pumpkin field | field id | `process_harvest_lot` | Live but bruise is not actually settable (F-12) |
| Holding temperature | Storage slice row: `holdingTempC`, `holdingRhPct`, `holdingWindowExceeded`, `storageLossPct` | lot id | `hold_produce` | **No alert before loss** (F-03) |
| Holding window | `produceHoldingWindowStatus` in the sales/storage slice | window/elapsed/exceeded | `hold_produce`/sale | Status only |
| Harvest window (planted) | None found; only the booking warning | — | `harvest_field` | Missing |
| Unharvested carry-over | `field:unharvested:<fieldId>:pumpkin` next season | marker, field id | `get_field_status` | Live |
| Contract delivery | `specialtyContractDeadlines` / `namedDeadlines` | due day, contract id | `settle_specialty_contract` | Live |

All published hints pass `validateRegisteredToolReference`/`noticeEnablingTool`, so no phantom tool is advertised. Advisory rows carry a non-settlement basis label.
