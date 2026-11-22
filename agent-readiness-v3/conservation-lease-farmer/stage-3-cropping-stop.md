# Stage 3 - Cropping stop

**Question:** do enrolled acres leave crop development, and does the agronomy tick respect the seam so no crop grows on them?

**Intent:** `lat.md/land-water.md#Reconsidered land enterprises` says enrollment "takes easement acres out of crop development through `field.enterpriseUse`, which `src/farmbench/engine/agronomy.ts#createAgronomySystem` skips". `lat.md/crops.md#Crop development` describes the per-tick field pass that would otherwise advance `cropStand`.

## What works now

- `FieldState.enterpriseUse?: 'conservation_easement'` is declared at `src/farmbench/engine/state/field-state.ts:171`. Enrolling a `restrictsCropping` enterprise sets it on the target field (`src/farmbench/engine/land-enterprises.ts:150`), and the seed-1 probe confirmed `enterpriseUse: "conservation_easement"` on F-001 immediately after enrollment.
- `createAgronomySystem` skips fields with `enterpriseUse !== undefined` in both the whole-field pass (`src/farmbench/engine/agronomy.ts:441`) and the zoned-field `advanceAllZones` pass (`src/farmbench/engine/agronomy.ts:1026`). A field under easement therefore receives no GDD-driven crop development, no pest pressure advance, and no zone crop advance.
- The seam is defensive across sibling systems: `buildFishPond` refuses a field with `enterpriseUse` (`src/farmbench/engine/animal-enterprises.ts:377`), and the energy-conversion path has equivalent gating, so enrolled acres cannot be silently re-purposed.
- Full-year seed-1 probe: after 365 `advance_one_day` calls with an active easement, the field still carried `enterpriseUse: "conservation_easement"` and no crop appeared; the agronomy skip held for the whole horizon.

## What is broken or missing now

- **CL-02 (HIGH): the restriction is enforced in simulation but not at the action layer.** No tool or work-order builder checks `enterpriseUse`. `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`) and the shared `createOperationWorkOrder` choke only refuse `field.energyUse` (`src/farmbench/tools/registry/field-work.ts:1038`); a grep for `enterpriseUse` across `src/farmbench/tools/` returns nothing. Seed-1 probe: after easement enrollment, `plant_field` with `fieldId: F-001`, `cropId: corn`, `acres: 40`, `seed_units: 120` returned `OK` with an **active** work order `WO-001` bound to machine `chisel_plow_12ft` and operator `W-owner`. The seed and machine hours are committed, but the agronomy tick skips the field, so the resulting stand never develops and can never be harvested. This is a genuine dead end that burns the persona's resources on acres it intentionally took out of production.
- **CL-05 (MEDIUM, also stage 5): the "one-year" lock does not reliably end.** `sweepExpiredLandEnterprises` (`src/farmbench/engine/land-enterprises.ts:185`) is the only code that deletes `enterpriseUse`, and its only production caller is `enrollLandEnterprise` (`:90`). No night pass invokes it, so a field whose enrollment has expired stays locked until the agent enrolls or terminates something else. The full-year probe ended at `yearIndex: 1` with the year-0 enrollment still active and `enterpriseUse` still set.

## Exact fixes

- Add an `enterpriseUse` refusal to the single field-work choke in `src/farmbench/tools/registry/field-work.ts:1038` (the same branch that handles `energyUse`), returning a domain rejection `FIELD_UNAVAILABLE` with `enablingTool: 'terminate_land_enterprise'` and data `{ fieldId, enterpriseUse }`. This covers `plant_field`, spray, fertilize, till, and harvest variants without per-tool duplicates, matching the comment already present in `src/farmbench/tools/registry-work-order-planting.ts` about one shared choke.
- Call `sweepExpiredLandEnterprises(state, clock)` from the Night tick or a dedicated land-enterprise night pass in `src/farmbench/engine/tick.ts`/`systems.ts` (following the pattern of other bounded night passes) so expired enrollments free their field at the year boundary even with no further tool call. Correct the expiry predicate in `enrollLandEnterprise`/`sweepExpiredLandEnterprises` so `expiresYearIndex = clock.yearIndex + 1` is not treated as active for both year 0 and year 1 (use a strict comparison or set `expiresYearIndex = clock.yearIndex`).
- Add a regression test under `tests/unit/engine/land-enterprises.test.ts` asserting: (a) a plant work order on an enrolled field is rejected with `FIELD_UNAVAILABLE`, and (b) the field's `enterpriseUse` is cleared by the night sweep once the expiry year passes.
