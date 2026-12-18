# Gate 6 — Observable and actionable (barley)

Verdict: **Partial.** Bin-heat, wet-holding, lot-quality and planting-deadline disclosures exist, but in the canonical zoned opening the crop-level alerts and projected protein read `field.cropStand`, which is never populated, so the barley-specific cause/severity/deadline/enabling-tool chain is missing exactly where it matters.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for rotation/Fusarium), `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_zone_detail`, `get_crop_guide`, `get_malting_n_guidance`, `get_storage_status`, `get_inventory`, `get_notices`, `get_profit_levers`. |
| Registration / availability predicate | Observability tools are phase `*` and read-only (`src/farmbench/tools/registry/observability.ts#observabilityToolEntries`). |
| Handler | `src/farmbench/tools/registry/observability.ts:686-764` (field status), `:2140-2231` (malting N guidance), `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#buildAlerts`. |
| Engine mutation | None (read-only). |
| Scheduler / Night caller | Night notices are persisted by `market-system.ts:690-699, 770-775` and read back by observation. |
| Persisted state | Stand stage/GDD/quality, `proteinInputs`, lot moisture/grade/don/germination, wet-holding hours, bin temperature. |
| Observation / alert | `predictedFloweringDay` + advisory basis (`observability.ts:713-722`); projected protein + 9–12.5% hint (`:743-764`); spray-window alert (`observe-alerts.ts:1444-1451`); infection alert (`:1398-1406`); standing-shatter alert (`:1380-1397`); SILO_HEATING notice; planting deadlines (`work-order-planning.ts:306-338`). |
| Recovery action | Each alert names an enabling tool (`spray_field`, `harvest_field`, `manage_storage`, `plant_field`, `get_replant_advice`). |
| Buyer / disposal gate | Not applicable (observation). |
| Ledger / NAV settlement | None; advisory projections are labelled `advisory-projection`/`advisory-forecast` and excluded from settlement (`src/farmbench/engine/observe.ts#ADVISORY_PROJECTION_BASIS`). |
| Exact source symbol | `src/farmbench/engine/pests.ts#cropSprayWindowAlert:1395`; `src/farmbench/engine/observe-alerts.ts:1444`; `src/farmbench/tools/registry/observability.ts:743`. |
| Evidence class | **Source-verified**. |

## What is disclosed

- Heading date is projected from planting day and GDD target, with the assumed GDD/day and `advisory: true` basis.
- Malting guidance (`get_malting_n_guidance`) publishes the response surface, the rate band that lands in 9–12.5% and timing uplifts; it is read-only and never applies a rate.
- The barley fungicide window (7 days before to 7 days after projected flowering) raises a `spray_field` alert at the profile action pressure, with a deadline day.
- Night storage notices name the lot, the realized heating loss and `manage_storage`.

## What is missing or unreachable

- `field.cropStand` is never set in the zoned opening (`src/farmbench/engine/crop-zone-commit.ts#writeZones:211-240` writes only `zones`), so the field-level barley alerts (`observe-alerts.ts:1398-1451`), projected protein (`observability.ts:743-764`) and projected flowering (`:713`) are null in a standard run. Zone observation publishes only stage, GDD and status (`observe.ts:4418-4438`).
- `plantingWindowDeadlines` derives candidate crops from zone `cropId` and the last history crop (`work-order-planning.ts:291-303`); the opening zones carry no crop id and the first season has no history row, so the first barley planting deadline is not surfaced.
- The standing-shatter alert exists, but only for `field.cropStand`, so it too is unreachable in the zoned opening.
- There is no next-season alert for an unharvested barley year (marker absent, Gate 5).
