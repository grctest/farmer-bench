# Stage 5: Alternatives — IPM scout farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`release_beneficials` and `start_work_order operation=weed tool=weeder|hoe` with activation; target matching, persistence/expiry, spray disruption, costs and seedbank effects.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `release_beneficials` in field-work/greenhouse groups; weed work orders via `createOperationWorkOrder` | source-verified |
| Provider schema / fallback | `beneficialId`, `pestId`, `tool`, `attachmentId` registered | source-verified |
| Dispatcher validation | `isBeneficialId`, `MAX_BENEFICIAL_RELEASES_PER_FIELD=6` | source-verified |
| Handler | `engine/beneficials.ts#releaseBeneficials` (119) → input product purchase and field release | source-verified |
| Engine mutation | `beneficialSuppression` (345) feeds `fieldPestQuality`; spray completion removes active releases (`crop-operations.ts:729-735`) | source-verified |
| Scheduler / Night caller | `weedCompletionCharges` (`agronomy.ts:412`, caller at `:1616`) posts labour/fuel/wear once; `weedToolDecision` evaluates stage eligibility | source-verified |
| Persisted state / invariants | Release expiry stored per field; bounded arrays | source-verified |
| Observation / alert | Beneficial status exposed in `get_field_status` | source-verified |
| Ledger / NAV / scoring | Non-chemical costs post once; seedbank mutation reaches yield/grade | source-verified |

## Positive path

A target-matched beneficial release suppresses its pest until expiry, and a weeder/hoe completion charges real resources while reducing the seedbank.

## Negative / guard path

A non-target pest or ineligible weed stage is refused; a broad-spectrum spray ends active releases so chemical and biological control cannot be double-credited.

## Exact source citations

- `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `#beneficialSuppression`, `#cropRelevantPestIds`
- `src/farmbench/engine/agronomy.ts#weedCompletionCharges`
- `src/farmbench/engine/application-constraints.ts#weedToolDecision`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
