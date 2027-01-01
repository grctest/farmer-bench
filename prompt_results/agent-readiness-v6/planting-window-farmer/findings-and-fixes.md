# Findings and fixes

Re-derived **2026-12-29** from current source for `prompts/scenario-prompts/28-planting-window-farmer.md`.

Evidence class: `source-verified` only. No runtime probe was run. Severity scale:
Critical → High → Medium → Low.

## Resolved since the prior pass (re-verified in source)

| id | Prior status | Current source evidence |
|---|---|---|
| V28-01 (High) | fixed | `registry-work-order-planting.ts` rejects `finalPlantingOverride` / `final_planting_override` with `VALIDATION_ERROR` in both `createPlantingWorkOrder` (~1390) and `createZonedPlantingWorkOrder` (~1886) and never stores it on `effectData` |
| V28-02 (High) | fixed | `get_replant_advice` reads persisted `stand.plantingDay` and `stand.crustRain48hMm`; caller `plantingDay` is echoed in `ignoredArgs` and never used for the trigger |

## Open findings

### F28-A — `get_replant_advice` lets a caller crop override the persisted stand crop (Low)

- **Where:** `src/farmbench/tools/registry/observability.ts#getReplantAdvice` (order 1.95, `get_replant_advice`).
- **Current code:**
  ```ts
  const cropArg =
    stringArgAny(input, 'crop', 'cropId', 'crop_id') || stand?.cropId;
  const cropId = cropArg as keyof typeof REPLANT_TRIGGERS;
  ```
  The caller-supplied `crop_id` / `cropId` then drives `replantTriggered(cropId, plants, janDay)`,
  the returned `cropId`, and the `targetPlantsPerAcre` fallback.
- **Effect:** For a planted stand the caller can make the tool report a different crop and apply a
  different population threshold, and where `stand.replantRecommended` is still undefined the
  derived `trigger` can be wrong. It does not mint cash or change settlement, but it is materially
  misleading advice.
- **Fix:** source the crop only from `stand.cropId` for the trigger table; when a caller crop is
  supplied, either reject it (`VALIDATION_ERROR` / `PRECONDITION_FAILED`) or echo it in `ignoredArgs`
  and never let it drive `replantTriggered` or the reported `cropId`:
  ```ts
  const cropId = stand?.cropId as keyof typeof REPLANT_TRIGGERS;
  // caller crop/cropId/crop_id, when present, becomes ignoredArgs
  ```
  Keep the `crop` alias decision consistent with the schema (see L-01).
- **Positive regression:** plant `soybean` on a field, call `get_replant_advice` with `crop_id:'corn'`;
  expect `cropId === 'soybean'` and the soybean threshold/target to be used.
- **Negative regression:** a caller crop argument must not change `replantRecommended` or the
  returned `targetPlantsPerAcre`; it must be reported in `ignoredArgs` or rejected.

### L-01 — `get_replant_advice` description/schema drift (Low)

- **Where:** `src/farmbench/tools/registry/observability.ts#getReplantAdvice` description "Accepts
  fieldId/field_id and optional crop" vs `fallbackArgKeysFor('get_replant_advice')` /
  `input-schema-fallbacks.json` (`tools.get_replant_advice` = `action`, `cropId`, `fieldId`,
  `field_id`, `plantingDay`).
- **Observed via pure boundary read (non-mutating):**
  - exported schema exposes `crop_id` (canonical), not `crop`; `validateToolArgs` rejects
    `{crop:'corn'}` as an additional property;
  - `rainMmLast48h` is not a declared key, so the handler's echo path for it is unreachable through
    the dispatcher (only `plantingDay`/`planting_day` is reachable).
- **Fix:** align the description to advertise `crop_id` only (and drop the unreachable
  `rainMmLast48h` echo or add it to the schema), or add `crop` as an alias in
  `TOOL_ARG_KEYS_BY_NAME`. No settlement impact.
- **Positive regression:** `validateToolArgs(get_replant_advice, {field_id:'F1', crop_id:'corn'})`
  passes; the description names `crop_id`.
- **Negative regression:** `validateToolArgs(get_replant_advice, {fieldId:'F1', crop:'corn'})` must
  not claim a supported argument in the description unless the schema admits it.

### L-02 — residual `finalPlantingOverride` internal parameter and invariant cell (Low)

- **Where:** `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage` still accepts
  `override?: boolean`; `src/farmbench/engine/scheduler/work-orders.ts:187` still types
  `finalPlantingOverride?: boolean`; `src/farmbench/engine/state/invariants-foundation.ts:825`
  still validates it.
- **Effect:** Dead from the public tool surface (V28-01 rejects the argument), so no exploit is
  reachable. It is helper/type drift that can re-open the bypass if a future caller passes the flag
  directly.
- **Fix:** remove the override parameter and work-order type field, or make it non-serialised and
  add an invariant that a persisted plant work order never carries it.
- **Positive regression:** a persisted plant `effectData` never has `finalPlantingOverride`; a
  public `plant_field` call with it still returns `VALIDATION_ERROR`.
- **Negative regression:** a hand-constructed `effectData.finalPlantingOverride = true` is rejected
  by the invariant (or cannot exist by type).

## Monitored (not defects)

- `plantingWindowDeadlines` are surfaced by `get_upcoming_obligations.planningDeadlines`, not by
  `buildObservation`'s `namedDeadlines`. The deadline and its enabling tool are still observable; no
  action needed unless the desired surface is `get_observation` itself.
- A plant booking on a farm with no serviceable machine returns `NO_CAPABLE_EQUIPMENT` from
  `bindRunnableCropWorkOrder` while leaving the proposal in state; the order is re-activatable once a
  machine exists. Worth watching, not a proven defect.

## Implementation status (2026-12-31)

All open findings in this folder are fixed and verified against the current source.

| Finding | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| F28-A — `get_replant_advice` caller crop override | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getReplantAdvice`: crop sourced only from `stand.cropId`; caller `crop`/`cropId`/`crop_id` and `plantingDay`/`planting_day` echoed in `ignoredArgs` (all return branches) | `tests/unit/agent-readiness-v6-planting-window-farmer.test.ts` — "F28-A caller crop cannot override the persisted stand crop", "F28-A caller plantingDay is echoed in ignoredArgs and never drives the trigger" (pass) |
| L-01 — replant description/schema drift | Low | Implemented and verified | Existing tree fix confirmed: `src/farmbench/tools/input-schema-fallbacks.ts` `HANDLER_ARG_KEY_MAPS.get_replant_advice` admits `crop`, `cropId`, `crop_id`, `rainMmLast48h`, `rain_mm_last_48h`, `zoneId`, `zone_id`; exported schema exposes them | `tests/unit/agent-readiness-v6-planting-window-farmer.test.ts` — "L-01 replant advice schema admits crop, crop_id and rain override" (pass); `validateToolArgs` accepts `{fieldId,crop}` and rejects unknown keys |
| L-02 — residual `finalPlantingOverride` internal parameter/invariant cell | Low | Implemented and verified | `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage` override parameter removed; `src/farmbench/engine/crop-completion.ts` call updated; `src/farmbench/engine/scheduler/work-orders.ts` effect type field removed; `src/farmbench/engine/state/invariants-foundation.ts` rejects `finalPlantingOverride` on persisted plant `effectData`; stale engine tests updated to corrected contract; `lat.md/crops.md` and `lat.md/tests/unit-engine.md` updated | `tests/unit/agent-readiness-v6-planting-window-farmer.test.ts` — "L-02 persisted plant effect data rejects finalPlantingOverride", "L-02 public plant_field still rejects finalPlantingOverride" (pass); updated final-planting tests in `tests/unit/engine/soil-planting-rewards.test.ts` and `tests/unit/engine/planting-establishment.test.ts` (pass) |

### Re-verified resolved items

- **V28-01 (High):** public planting tools still reject `finalPlantingOverride` / `final_planting_override` with `VALIDATION_ERROR` in both creation paths (`registry-work-order-planting.ts`); re-confirmed by the new `plant_field` test.
- **V28-02 (High):** `get_replant_advice` reads persisted `stand.plantingDay` and `stand.crustRain48hMm`; caller `plantingDay` is now echoed in `ignoredArgs` and never drives the trigger (regression test passes).

### Intentional behavior changes

- `finalPlantingCoverage(cropId, plantingDay)` no longer accepts an override; post-deadline planting always voids coverage at `FINAL_PLANTING_VOID_FACTOR` (0.7) when settled through the engine.
- A `get_replant_advice` call with a caller-supplied crop now reports the persisted stand crop and lists the caller crop/planting-day keys in `ignoredArgs` instead of letting them change the report.
