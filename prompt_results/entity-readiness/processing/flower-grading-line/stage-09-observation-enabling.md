# Stage 9 — Observation and enabling tool

**Verdict: Failed (High FG-05).** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Status tool | `get_value_added_status` (`field_work`, phase `*`, readOnly) publishes lines, capacity, used/remaining kg, batches, age, shelf-life remaining, spoilage share, engine sale price, envelope, flower vase-life/turgor/damage and enabling tools. | `tools/registry/value-added-processing.ts#get_value_added_status` (`:177-305`) | source-verified |
| Observation | `buildObservation` includes `valueAdded` only when the seam exists; `valueAddedObservation` publishes line capacity/used/remaining, batches, `outputGrade`, spoilage, `registerPriceCentsPerKg`, `estimatedRevenueCents`, `lineCatalog`. | `observe.ts:4664-4668`; `observe-alerts.ts#valueAddedObservation` (`:2304-2437`) | source-verified |
| Alerts | `valueAddedAlerts` raises spoiled/pending-expiry rows using `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7`; `flowerCoolerAlerts` raises `COOLING_REQUIRED`/`COOLER_FULL`; notices mirror deadlines onto the wall. | `observe-alerts.ts:2226-2265, 2666-2695`; `value-added-processing.ts#recordNightNotice` | source-verified |
| Sale gating | `availableToolsForState` exposes `sell_product` when processed inventory or value-added lines/batches exist; florist `sell_direct`/`florist_direct` accept raw cut flower bunches with a persisted florist grade, with **no requirement** that they passed the bench/line. | `registry.ts#availableToolsForState` (`:1054-1088`); `market-channels.ts:641-682` | source-verified |
| Grade counts / holding conditions in observation | `valueAddedObservation` has no per-grade a/b/c/cull counts and no holding temperature/RH for the line; those live in `flowerEnterpriseObservation` / `hold_flowers` state but are not tied to a line batch. | `observe-alerts.ts:2323-2437` | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Line capacity / batch / shelf-life / enabling tool observable | Yes (value-added status + observation) | `get_value_added_status`, `valueAddedObservation` |
| Grade counts and holding conditions in observation | **No** | `valueAddedObservation` |
| Florist sale tools require/detect a graded/packed batch | **No** — raw bunches sell directly | `availableToolsForState`, `market-channels.ts` |

**Fix:** FG-05 — add a state predicate in `tools/registry.ts#availableToolsForState` so premium florist outlets (`florist_direct`) require a graded/packed batch (or route raw bunches to the bench with an enabling hint), and extend `engine/observe.ts#buildObservation` / `valueAddedObservation` with `gradeCountsByFloristGrade`, `holdingTemperatureC`/`holdingRhPct` and a line-specific `nextEnablingTool`.
