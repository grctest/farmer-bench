# Gate 6 — Observable and actionable

**Verdict: Partially functional (source-verified).**

Most alerts exist and name a resolvable `enablingTool`: `crop:head_rot`
(`spray_field`), the crop protectant window, `crop:bean_shatter`
(`harvest_field`), the field unharvested alert, `SILO_HEATING`
(`manage_storage`), the aeration alert, and the planting-deadline observation
(`plant_field`). Two gaps remain:

- **F6 (Medium)** — there is no alert for a persisted dryer air temperature
  above `maxDryingAirTempCForCrop('dry_bean')` (35 °C); the first disclosure is
  the `dry_batch` response after the damage (and, in current source, the batch
  is refused first — **F1**).
- **F7 (Low)** — the `WET_HOLDING_LIMIT` notice carries no `enablingTool`.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `get_field_status`, `get_storage_status`, `get_spray_stop_status`, `get_replant_advice`, `get_observation`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`; observation always available. |
| Handler | `registry/observability.ts`; `engine/observe.ts#buildObservation`. |
| Engine mutation | none — read-only. |
| Scheduler / Night caller | `tick.ts#runTick` builds observations and pushes notices. |
| Persisted state | `notices[]` (`code`, `enablingTool`), `field.cropStand`, `state.dryer.airTemperatureC`, `inventory[]` lot readout. |
| Observation / alert | `observe-alerts.ts`: `crop:head_rot`, `crop:spray_window`, `crop:bean_shatter`, `crop:standing_shatter` (canola/other), `field:unharvested`, `SILO_HEATING`, aeration alert; `observe-views.ts` `explain.qualitySplit`, `sclerotiniaPressurePct`. |
| Recovery action | `spray_field`, `harvest_field`, `manage_storage` (`dry_batch`, `aerate`, `refuel_dryer`). |
| Buyer / disposal gate | `settledLotPriceCents` quote in the observation. |
| Ledger / NAV | none for read-only observation. |
| Source symbols | `observe-alerts.ts` `crop:head_rot` (line ~1667), `crop:bean_shatter` (line ~1760), `field:unharvested` (line ~1410); `drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C`; `market-system.ts` `WET_HOLDING_LIMIT` notice (no `enablingTool`). |
| Evidence class | source-verified |

## Earliest actionable disclosures

| Risk | Earliest alert | Enabling tool | Resolves? |
|---|---|---|---|
| Planting deadline | `plantingWindowDeadlines` (deadline observation) | `plant_field`, `get_replant_advice` | yes |
| Soil temperature gate | `soilTemperatureGate` advisory | `plant_field` | yes |
| Head-rot pressure (host group in-season) | `crop:head_rot` when `infectionPressure >= 0.3` | `spray_field` | yes (but pressure itself is under-fed, F4) |
| Protectant window | `cropSprayWindowAlert` | `spray_field` | yes |
| Pod set / drought | `observe-views` drought readout | `irrigate_field` | yes |
| Harvest moisture | `get_storage_status` / `observe-views` grain readout | `manage_storage` | yes |
| Dryer temperature | **none (F6)** | — | no |
| Bin heat | `SILO_HEATING` notice | `manage_storage` | yes (when reachable) |
| Bean pod shatter | `crop:bean_shatter` past day 234 | `harvest_field` | **tool refused post-deadline (F3)** |
| Wet holding limit | `WET_HOLDING_LIMIT` notice | **none (F7)** | no |
| Unharvested legacy | `field:unharvested` | `harvest_field` | yes |

## Deadline visibility

- `crop:bean_shatter` fires after day 234 (`dryBeanPodShatterLb > 0`); it does
  **not** carry a `deadlineDay` field, so the agent only learns after the loss
  begins. A pre-deadline warning is part of the F3 fix.
