# Stage 4 - Termination

Goal: `terminate_intercrop` with field id; minimum age, one-time termination, per-cover N credit, residue, forage removal, zoned-field behavior and year-boundary timestamps; keep this direct companion path distinct from `terminate_crop` work-order cover termination.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `intercropping.ts` order 153, phase `M/A/E` (`tools/registry/intercropping.ts:86-131`) | source-verified |
| Active companion path | when the field has an un-terminated companion the tool calls `terminateIntercrop` directly (`tools/registry/intercropping.ts:97-125`) | source-verified |
| Work-order alternative | only when no active companion: a bound `terminate_cover` order is required, otherwise `ENABLING_TOOL_REQUIRED` naming `terminate_crop`/`start_work_order` (`:103-124`) | source-verified |
| Prior C-60-1 | "terminate requires an order that `createTerminateWorkOrder` refuses for companion-only fields" does **not** reproduce: the companion branch needs no order (`:103-112`) | source-verified |
| Min age | `INTERCROP_MIN_TERMINATION_AGE_DAYS` 30 on absolute ordinals (`engine/intercropping.ts:455-462`) | source-verified |
| One-time | refused once terminated (`:448-450`) | source-verified |
| N credit | `profile.nitrogenCreditKgHa` applied through `src/farmbench/engine/soil.ts#applyNutrients` (`:463-476`) | source-verified |
| Residue | `residueKgHa += biomassKgHa * 0.6` (`:476-479`) | source-verified |
| Forage removal | `forageKgHa = 0` (`:480`) | source-verified |
| Eligibility read | `coverTerminationReady` (`:489-500`) published as `terminationEligible` | source-verified |
| Zoned fields | the companion seam is field-level; zone stands are not touched (`FieldState.intercrop`), so a zoned field terminates the field record only | source-verified |
| Year-boundary stamps | `terminatedYearIndex`/`terminatedDay` persisted | source-verified |
| Distinct from terminate_crop | `terminate_crop` work orders act on crop stands through `applyFieldOperationCompletion` and `coverCropNitrogenCredit` (`src/farmbench/engine/crop-operations.ts:1480`); the companion path uses the profile table - F-60-02 | source-verified |

## Trace

`terminate_intercrop` -> active companion check -> age/one-time checks -> `applyNutrients(N credit)` + residue + forage zero + termination stamp. The work-order alternative only applies when no companion is active, and then it can only find a bound `terminate_cover` order.

## Verdict

Functional with a credit-authority split (source-verified).
