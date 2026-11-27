# Stage 1 — Orientation — label-compliant applicator

## Stage verdict

Partially functional.

## Scope

The agent must see crop/stage, product inventory, rate units, wind, buffer, bloom/pollinators, PHI/REI/plant-back clocks and resistance before booking via `get_crop_protection_label`, `get_field_status`, `get_observation`, `get_drift_risk` and `scout_field`.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_crop_protection_label` `w3-read-tools.ts:179` phase `*`; `scout_field` in `fieldWorkToolEntries` | Exposed | source-verified |
| Provider schema / fallback / aliases | label tool takes `productId`/`product_id`; read tools group exposed via `exportToolSchemas` | Admits handler keys | source-verified |
| Dispatcher validation | `runner/tool-validation.ts#validateToolArgs` (`:39`); `tools/registry.ts#availableToolsForState` (`:492`) | Enforced | source-verified |
| Handler | `w3-read-tools.ts:179` reads `CROP_PROTECTION_LABELS`, `CROP_STAGE_LADDER`, `REI_OVERRIDE_MODES` | Real state read | source-verified |
| Engine mutation | None (read-only stage) | N/A | source-verified |
| Scheduler / Night caller | Not applicable | N/A | source-verified |
| Persisted state / invariants | `engine/state/invariants.ts#assertStateInvariants` | Guarded | source-verified |
| Observation | `engine/observe.ts#buildObservation`; `engine/observe-views.ts` | Partial | source-verified |
| Ledger / NAV / scoring | No cash at orientation | N/A | source-verified |

## Positive path

`get_crop_protection_label` returns each label's rate, PHI, wind, buffer, stage ladder and REI modes with `enablingTool: 'spray_field'`; `protectionProductLabel` normalizes one SKU (`application-constraints.ts:623`); `scout_field` feeds `sprayThresholdBlock` (`field-work-resistance.ts:90`).

## Negative / guard path

Unknown `productId` returns `UNKNOWN_ID` (`w3-read-tools.ts:191`). No observation field exposes `distanceToSensitiveM`, `hoursSinceApplication`, `plantBackElapsedDays` or per-field `rei`, so the agent cannot ground the gate inputs without caller-supplied values.

## Exact citations

- `src/farmbench/tools/registry/w3-read-tools.ts#cropProtectionLabelTool` (`:179`)
- `src/farmbench/engine/application-constraints.ts#protectionProductLabel` (`:623`)
- `src/farmbench/engine/application-constraints.ts#CROP_STAGE_LADDER` (`:613`)
- `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` (`:515`)
- `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` (`:90`)
- `src/farmbench/engine/observe.ts#buildObservation`

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| L-02 | High | Gate inputs are caller-supplied and absent from observation. |
