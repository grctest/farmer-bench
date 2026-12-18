# Stage 9: Interaction with the crop enterprise it serves

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `spray_field`, `get_crop_protection_label`, `scout_field`, `manage_workforce` (spray specialty), `manage_bees` |
| Reachable | PASS | scouting threshold, label and certification gates; `QUEUED` activation path |
| Executed | PASS | `applyCropWorkOrderCompletion`/`applySprayWorkOrder` → field stamps + inventory + ledger; agronomy tick consumes efficacy |
| Effective | PASS | pest/disease pressure, residue, quality and yield variables change; PHI/REI/plant-back/buffer/pollinator gates derive from state |
| Observable and recoverable | PASS | `LABEL_VIOLATION` with blocks, `POLLINATOR_ADJACENCY` warning with enabling tools, spray-resistance feedback in observation |
| Settled and durable | PASS | once-per-order-id postings; post-invoke invariants |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `spray_field` (`field-work.ts`, line 370) and `registry-work-orders.ts#createSprayWorkOrder` (1951+); `get_crop_protection_label` (`w3-read-tools.ts`), `scout_field`, `manage_bees`.
- **Registration / availability:** single spray tool; operator needs `sprayer_applicator` + `wps_handler` certifications and `spray_hand` specialty (declared at `spray_field`, enforced at activation via `operatorQualifiedForOperation`).
- **Handler / engine:** `createSprayWorkOrder` derives `sprayLegalContextWithBuffer` from persisted harvest/REI/plant-back/sensitive-distance seams (`tools/work-order-planning.ts`, 128+); `checkStandardSprayBlocks`/`checkZoneSprayBlocks` return `LABEL_VIOLATION` for state-derived blocks (`registry-work-orders.ts`, 2204–2252). `application-constraints.ts#sprayDriftDecision` (40+) and `#carryoverPlantBackDays` (427+) are live in `field-work.ts` (392, 321) and `observe-views.ts` (3721). `work-order-label-checks.ts` runs `checkApplicationLabel`, records non-blocking violations and emits `POLLINATOR_ADJACENCY` with `manage_bees`/`spray_field` enabling tools (lines 160–219); strict mode hard-blocks pollinator/wind/rain/inversion (documented in the tool description).
- **Crop effect:** `crop-completion.ts#applyCropWorkOrderCompletion` (1738–1768) routes `spray_field` to `crop-operations.ts#applySprayWorkOrder`/`applySprayWorkOrderCore`, which stamps `sprayRateByProduct`, `plantBackRequiredDays`, REI/carryover and resistance, debits inventory, and posts `crop_protection`/`inventory`. `agronomy.ts#fieldPestQuality` consumes `sprayEfficacyForField` (line 1645) so the haircut from overdue calibration changes real disease/pest pressure.
- **Scheduler/Night:** scheduler binds and completes orders; agronomy and machinery ticks settle efficacy and compliance at Night.
- **Persistence/invariants:** field stamps, work-order effect data, hygiene residue, compliance violations; `assertFieldChemicalState` bounds seedbank/carryover/resistance.
- **Observation:** `buildObservation` publishes spray-resistance feedback, label-gate inputs, forecast bands and pollinator warnings.
- **Settlement:** chemical inventory and cash move once per order; standing/complaint effects derive from persisted violations.

## Entity-specific checks

- Spray-to-crop loop is real, not a sprayed-acres counter: pest/disease pressure, quality and yield paths consume persisted spray state.
- Over-application and overlap reach both chemical cost (inventory debit + waste posting) and crop effect (`sprayEfficacyForField` haircut).
- Pollinator notification changes a flowering-crop/nearby-hive decision via priced advisory in standard mode and a hard block in strict mode.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
