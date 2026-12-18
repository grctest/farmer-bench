# Stage 3 — Cropping stop

**Stage verdict:** **Partially functional — one High open finding (F-02).** Full-acre conservation easements do stop agronomy and planting through `field.enterpriseUse`. **Partial-acre easements do not**: `enterpriseUse` is stamped only when every acre is committed, and the acres-based gate that would protect the remaining acres has no live tool caller. Hunting leases correctly impose no conservation restriction.

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| `enterpriseUse` stamped only for full commitment | `enrollLandEnterprise` lines 276-292: `const committed = croppingAcresForLandEnterprise({acres: candidate.acres, enrolledAcres}) <= 0` gates `enterpriseUse: 'conservation_easement'` | source-verified |
| `croppingAcresForLandEnterprise` subtracts committed acres | `land-enterprises.ts#croppingAcresForLandEnterprise` = `max(0, field.acres - (field.enrolledAcres ?? 0))` | source-verified |
| Agronomy skips a fully committed field | `src/farmbench/engine/agronomy.ts#cropFullyCommittedForField`: `field.enterpriseUse !== undefined && croppingAcresForLandEnterprise(field) <= 0`; used at agronomy tick lines 1334 and 2094 | source-verified |
| Planting handler refuses `enterpriseUse` fields | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` line 678 → `PRECONDITION_FAILED` with `enablingTool: 'terminate_land_enterprise'` | source-verified |
| Contractor/hire and perennial paths also check `enterpriseUse` | `registry/machinery/hire-contractor.ts` lines 294-302; `engine/perennial-blocks.ts` line 427; `engine/animal-enterprises.ts` line 321 | source-verified |
| Acres-based gate exists but is **never wired** | `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder` (`ACRES_EXCEED_CROPPABLE`, `enablingTool: 'terminate_land_enterprise'`) is called only inside `planPlantFanout` (line 202) and `planHarvestFanout` (line 281), each guarded by `input.croppingAcresField !== undefined`; the live tool call sites (`registry-work-order-planting.ts:1946`, `registry-work-order-harvest.ts:700`) never pass `croppingAcresField` | source-verified |
| `croppingFractionForField` has no live caller | defined at `agronomy.ts:1233`, no references elsewhere in `src/` | source-verified |
| Hunting lease does not set `enterpriseUse` | `LAND_ENTERPRISES.hunting_lease.restrictsCropping === false`; `enrollLandEnterprise` leaves `fields` untouched for non-restricting kinds | source-verified |
| Prior audit F2 "partial-acre enrolled acres remain croppable" | historical finding; confirmed open at current symbols | historical → confirmed open |

## Complete trace

- **Public tool / action and exact schema:** no dedicated "stop cropping" tool. The relevant public verbs are `enroll_land_enterprise` (`fieldId`/`field_id`, `kind`, `acres` — stage 02) and the existing `plant_field`/`harvest_field` work-order tools (see `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts`). `ACRES_EXCEED_CROPPABLE` is a result code in `zone-fanout.ts#CroppingAcreGateResult`, not a tool action.
- **Registration and availability predicate:** `enroll_land_enterprise` is registered once (stage 02). Planting/harvest tools are registered in `field_work`; their availability is unaffected by land-enterprise state.
- **Handler / engine mutation:** `enrollLandEnterprise` mutates `field.enrolledAcres` always (for both kinds? **no** — only for `restrictsCropping` kinds; hunting leases leave fields untouched) and `field.enterpriseUse` only when `croppingAcresForLandEnterprise(...) <= 0`. Agronomy skip is in `createAgronomySystem.run` via `cropFullyCommittedForField`.
- **Scheduler / Night caller:** agronomy runs on the standard system set (`systems.ts#createStandardSystems`, always included). Work orders bind through the scheduler; the acres gate is in the fan-out helper, not the work-order binder.
- **Persisted state and invariants:** `field.enrolledAcres`, `field.enterpriseUse` (declared in `src/farmbench/engine/state/field-state.ts` lines 120 and 237 and re-declared in `land-enterprises.ts` module augmentation). `assertLandEnterpriseState` does **not** check `field.enrolledAcres` against `enterpriseUse` consistency.
- **Observation / alert:** `landEnterpriseStatusView.enrolledAcresByField` publishes `enrolledAcres` and `croppableAcres`; the planting refusal names `terminate_land_enterprise` as the enabling tool. No alert warns that enrolled acres are still being cropped in the partial case.
- **Ledger / NAV settlement:** unchanged from stage 02 — the payment posts once; enrolled acres are not a separate NAV asset.
- **Exact source symbols:** `land-enterprises.ts#enrollLandEnterprise`, `#croppingAcresForLandEnterprise`, `#croppingAcresZoneIds`; `agronomy.ts#cropFullyCommittedForField`, `#croppingFractionForField`, `#createAgronomySystem`; `zone-fanout.ts#rejectOversizedCroppingOrder`, `#planPlantFanout`, `#planHarvestFanout`; `registry-work-order-planting.ts#createPlantingWorkOrder`.

## Checks

- **Full-acre conservation:** pass — `enterpriseUse` set; agronomy skip and plant refusal both fire.
- **Partial-acre conservation:** **fail (F-02)** — `enterpriseUse` absent; agronomy advances the whole field; plant and harvest tools do not gate acres; `croppingFractionForField` is dead; `rejectOversizedCroppingOrder` is unreachable from any tool. The agent collects easement rent on acres it can still crop and harvest.
- **Hunting lease restriction:** correctly absent (by design, `restrictsCropping: false`); no silent conservation flag.
- **Existing crop at mid-year full enrollment:** full commitment stops development of the standing crop (the field is skipped wholesale rather than scaled) — a consequence of the same whole-field flag design; reported as part of F-02's fix scope.
- No runtime probe was performed.
