# Stage 1 — Orientation

**Question:** does the agent see soil moisture, frozen state and trafficability via `get_field_status` / `get_machinery_status` and `buildObservation`?

## What works

- `get_field_status` is registered and returns soil water/temperature plus trafficability; `FieldObservation` now carries `trafficabilityReason` from `soilTrafficabilityReason` (`src/farmbench/engine/observe.ts:148`, populated at `src/farmbench/engine/observe-views.ts:1183`). The reason helper is no longer dead: `soil.ts#soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:410`) is called both by the machinery tick and the observation view.
- Frozen/wet thresholds agree: `soilTrafficabilityReason` uses `temperatureC < 2` (`soil.ts:411`) and `isTrafficable` uses the same `< 2` (`soil.ts:576`), fixing the old threshold disagreement.
- Machine wear state is observable: `mudWorkHours` and `weatherWearDeltaPct` are persisted (`machinery.ts:47-48`, `machinery.ts:189-195`) and surfaced in the machinery view (`src/farmbench/engine/observe-views.ts:1084`) and `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:287`).
- A soil water-filled-pore-space alert exists with `enablingTool: 'get_drainage_risk'` (`src/farmbench/engine/observe-alerts.ts:745-751`), and a mud-work-hours alert (`observe-alerts.ts:901-906`).
- Fallback schemas expose the needed args: `field_id`, `machine_id`, `trafficOverride` are in the shared closed key set (`src/farmbench/tools/input-schema-fallbacks.ts:149,346-475`), so native tool callers can express them.

## What is broken / missing for an agent

- There is **no pre-work trafficability alert**. The mud alert fires only after `mudWorkHours >= 2`, i.e. after work has already been forced; an agent deciding whether to schedule cannot see "field closed, reason frozen/saturated" in the alert stream. The reason is present in the field view but is not promoted to an actionable alert with an enabling tool (F-47-05).
- The WFPS alert is a waterlogging signal (>60% pore space), not the trafficability gate (95% plant-available water), so it can be open while the field is trafficable, or closed while a frozen field is blocked.
- No `wait_for_field_fit` read/wait tool. The only apparently fit-oriented primitive is `rest_until_fit`, which sleeps for owner recovery (see stage 3).

## How to fix

Add a `trafficabilityAlerts()` source in `src/farmbench/engine/observe-alerts.ts` that emits one alert per closed field with `code: 'FIELD_NOT_TRAFFICABLE'`, the reason string from `soilTrafficabilityReason`, `enablingTool: 'manage_work_windows'`, and a `reopenEtaDays` estimate from the freeze forecast. Wire it into `buildObservation`'s alert assembly (`observe-views.ts:1757+`).

**Docs:** `lat.md/crops.md#Soil`, `lat.md/tools#Observations`, `lat.md/weather.md#Work windows`.
