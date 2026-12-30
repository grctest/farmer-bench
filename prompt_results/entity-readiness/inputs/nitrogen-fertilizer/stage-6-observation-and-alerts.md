# Stage 6 — Observation and alerts

Verify the status/scouting tools and `buildObservation` disclose inventory, rate, window and the next enabling tool; a hidden expiry or empty inventory is agent friction.

## Complete trace

| Element | Exact source |
|---|---|
| Inventory read | `get_inventory` (`src/farmbench/tools/registry/observe.ts:478`), phase `*`, paged over `state.inventory` (lots carry `productId`, `quantity`, `unit`, `valueCents`) |
| Application history | `get_fertilizer_applications` (`observe.ts:721`) → `completedFertilizerApplications` (`compliance.ts:44`) |
| Nutrient status | `get_nutrient_status` (`observability.ts:2726`): returns `soil` pools, `nitrogenRecommendationLbAc` (corn 148 from catalog), `sufficiency` row, `growthStageAtApplication`, `enablingTool: fertilise_field` (validated via `validateRegisteredToolReference`) |
| Rate guidance | `get_corn_mrtn_n_rate_band` (`observe.ts:760`) → `authoritativeCreditedNRecommendation`; `get_crop_guide` (`observability.ts:1956`) exposes `nitrogenReferenceLbAc` |
| N balance | `get_nitrogen_balance` (`observability.ts:2816`): nitrate pool, mineralisation, denitrification, leaching, WPFS gate, `enablingTool: get_nutrient_status` |
| Field projection | `fieldDecisionProjection` (`observe-alerts.ts:3856`) → `nutrientAdvice` (soil lbs, sufficiency, MRTN band, credits, `enablingTool: fertilise_field`), attached to `FieldObservation` in `buildObservation` (`observe.ts:6153`) |
| Alerts | `observe-alerts.ts:1497–1508` pushes `nutrient:status` only when `erosionLossKgHa > 0 || soil.phosphorusKgHa > 12 || soil.potassiumKgHa > 90`; `enablingTool: get_nutrient_status`. No N-timing or N-shortfall alert exists |
| Expiry | Inventory lot `productExpiryDay` / `expiryDay` are never written by `src/`; no read exposes an expiration date |
| Work-order visibility | `get_work_orders` (`observe.ts:507`) paged; `get_observation` does not embed inventory lots (agent uses `get_inventory`) |

## Evidence matrix

| Claim | Exact symbol | File:line | Evidence class | Result |
|---|---|---|---|---|
| Inventory and empty inventory are visible | `get_inventory` | `src/farmbench/tools/registry/observe.ts:478` | source-verified | PASS |
| Rate and next enabling tool are disclosed | `get_nutrient_status` | `src/farmbench/tools/registry/observability.ts:2780–2795` | source-verified | PASS |
| Field observation projects N advice from persisted soil | `fieldDecisionProjection` | `src/farmbench/engine/observe-alerts.ts:3979` | source-verified | PASS |
| Applied applications are readable | `get_fertilizer_applications` | `src/farmbench/tools/registry/observe.ts:721` | source-verified | PASS |
| **Top-dress cutoff window disclosed before rejection** | no producer | `src/farmbench/engine/nutrient-timing.ts:269` (table not exposed) | source-verified | **FAIL (F-N7)** |
| **Fall-N window disclosed before rejection** | no producer | `src/farmbench/engine/nutrient-timing.ts:18` (constant not exposed) | source-verified | **FAIL (F-N7)** |
| **Expiry disclosed/visible** | `productExpiryDay` | `src/farmbench/engine/state/storage-state.ts:216` (never written) | source-verified | **FAIL (F-N4)** |
| N-specific alert fires on low N sufficiency | `nutrient:status` gate | `src/farmbench/engine/observe-alerts.ts:1497` | source-verified | **Partial (no N term)** |

## Gate verdict

**Partially functional.** Inventory, rate and the enabling tool are discoverable; the application window (top-dress cutoff, fall anhydrous) and expiry are not disclosed until a rejection, and the field alert does not trigger on N sufficiency alone.
