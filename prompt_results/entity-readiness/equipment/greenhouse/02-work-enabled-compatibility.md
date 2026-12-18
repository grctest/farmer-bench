# Stage 2: Capability and compatibility

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all six actions of `manage_greenhouse` share one provider-visible entry with alias-expanded closed schema |
| Reachable | PASS | climate actions require the seam; `beneficials` requires field + crop + seam + valid species |
| Executed | PASS | handler switch routes each action to its engine function |
| Effective | PASS | validated setpoints persist; release changes pest pressure; compatible species only |
| Observable and recoverable | PASS | `VALIDATION_ERROR`, `INCOMPATIBLE_BENEFICIAL`, `ENABLING_TOOL_REQUIRED`, `NO_ACTIVE_CROP`, `CONTROLLER_FAULT` |
| Settled and durable | PASS | setpoints/climate stored on field; release posts one `crop_protection`/`cash` pair |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Setpoint compatibility.** `setGreenhouseClimate` (`greenhouse-climate.ts`) accepts only `mode ∈ {vent,heat,closed}`, finite `setpointC` in `[2,40]`, finite `targetHumidityPct` in `[30,95]`; anything else → `VALIDATION_ERROR`. It writes to `field.greenhouseClimate` (`mode`, `setpointC`, `targetHumidityPct`), never to structure assets.
- **Fault removes the affected control.** If an active fault is `sensor`, all setpoints are refused; a `heater` fault refuses `heat`; a `vent` fault refuses `vent` (`CONTROLLER_FAULT`). This is the compatibility gate for a broken controller.
- **Beneficial compatibility.** `greenhouse.ts#beneficials` action requires `field.cropStand !== undefined` (`NO_ACTIVE_CROP`), `isBeneficialId`, `beneficialTargetsCrop(id, cropId)` from `beneficials.ts` (target pest guilds must match the crop's published `PEST_PROFILES`), a live seam (`ENABLING_TOOL_REQUIRED`), no `beneficialReleasedToday` duplicate (`PRECONDITION_FAILED`/`DUPLICATE_RELEASE`), and fewer than `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` active releases (`RECORD_CAP_EXCEEDED`). It then calls `releaseBeneficials` (paid, lot-aware) and `releaseGreenhouseBeneficials` (seam record).
- **No forged climate.** No handler argument writes `humidityPct`, `degreeHours`, `stickyCount`, `diseaseFactor` or `fault`; those are engine-owned. Status and `buildObservation` are read-only.
- **Seam vs structure.** `observe-views.ts#buildFieldObservation` publishes `greenhouse` only when `field.greenhouseClimate !== undefined`; protected structures are separate `state.structures` rows surfaced by `get_protected_structure_status`. A field with `protectedStructure` but no seam gets the flat frost buffer/quality multiplier only — never the managed-climate label.
- **Owner.** `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#setGreenhouseClimate`, `#releaseGreenhouseBeneficials`; `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`.

## Entity-specific checks

- A crop cannot be grown under the greenhouse *climate* label on a climate-less field: `setGreenhouseClimate` → `NOT_FOUND`, observation omits the block. **PASS (source).**
- Every handler action is expressible in the provider schema (actions are an open string; aliases expanded). **PASS (source).**
- Incompatible species are rejected before cash is debited (`beneficialTargetsCrop` runs before `releaseBeneficials`). **PASS (source).**

## Findings

No stage-specific finding. The divergence of the *published* disease factor is recorded in [stage 3](03-field-conditions.md) / `GH2-DISEASE-TERM`.

Back to the [pack index](README.md).
