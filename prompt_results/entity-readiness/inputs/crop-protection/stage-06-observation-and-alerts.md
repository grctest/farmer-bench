# Stage 6 — Observation and alerts

Result: **fully functional**. Gates: E pass · R pass · X pass · F pass · O pass · S pass · P pass. Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Label table, REI modes and stage ladder are readable in every phase | `src/farmbench/tools/registry/w3-read-tools.ts#get_crop_protection_label` (225–260), `phase: '*'`, `readOnly: true` | source-verified |
| Field observation discloses REI/plant-back/PHI hard-gate inputs | `src/farmbench/engine/observe.ts#buildObservation` (375–424) | source-verified |
| Inventory, price and pending deliveries are observable | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_inventory`, `get_observation`); `lat.md/tools.md#Observations` (`pendingInputs`) | source-verified |
| Sprayer hygiene, expiry and contamination alerts are live | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` (927–967); `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` | source-verified |
| Pest/resistance and field-decision reads carry confidence and enabling tools | `src/farmbench/engine/observe-alerts.ts#pestProfileDisclosure`, `#fieldDecisionProjection`; `lat.md/tools.md#Observations` | source-verified |
| Alerts/notice hints resolve to registered tools | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | source-verified |

## Complete trace

- **Public tool/action and exact schema:** `get_crop_protection_label` (optional `productId`), `get_field_status`, `get_inventory`, `get_work_orders`, `get_notices`, `get_observation`, `get_safety_status`, `get_drift_risk` (via `registry/community.ts`), `get_crop_guide`. All are phase `'*'` read-only entries whose generated schemas keep only identity, filter and paging keys.
- **Registration and availability:** `observeToolEntries` (order 0+), `observabilityToolEntries` (with `get_field_status` 1.5, `get_nav_breakdown` 6.6, `get_crop_guide` 7.5), `w3ReadToolEntries` spread at `observability.ts` line 2922. `providerVisibleTools` hides no placeholder here; `availableToolsForState` keeps all in every phase.
- **Handler:** `get_crop_protection_label` maps `CROP_PROTECTION_LABELS` and returns `productLabel`, `stageLadder`, `reiModes`, `basis`, `enablingTool: spray_field`; `buildObservation` runs `checkApplicationLabel` against neutral conditions for the labelled product of field 0 and publishes derived REI/PHI/plant-back values with absent stamps left `null`.
- **Engine mutation:** none; all reads are projections.
- **Scheduler/Night caller:** alerts are rebuilt each round by the provider loop; Night notices with deadlines are mirrored into scheduled deadline rows (`lat.md/tools.md#Observations`).
- **Persisted state and invariants:** observations read `field.rei`, `field.plantBack*`, `field.herbicideCarryover`, `state.inventory`, `state.workOrders`, hygiene storage records with `expiryYearIndex`/`expiryDay`; no observation writes state.
- **Observation/alert:** `basis` labels distinguish advisory projections from persisted truth (`ObservationBasis`, `ADVISORY_PROJECTION_BASIS`, `FORECAST_BASIS`); sprayer hygiene alerts name the next enabling tool; `noticeEnablingTool` normalizes hints so text-only agents do not follow a phantom id.
- **Ledger/NAV settlement:** none (read-only). `get_nav_breakdown` reconciles persisted values.
- **Exact source symbols:** `src/farmbench/tools/registry/w3-read-tools.ts#get_crop_protection_label`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` / `#storageEfficacyFactor`.
- **Evidence class:** source-verified.

## Residual friction (CP-2, recorded in stage 7)

`storageEfficacyFactor` discloses aged/expired stock as an advisory efficacy factor, but the purchase-stock `EXPIRED_STOCK` gate in `createSprayWorkOrder` is keyed to the literal substring `EXPIRED` in a lot id and can be bypassed by a caller-supplied `expiredStockOverride`. The expiry fact is observable; the authorization for overriding it is not state-backed.
