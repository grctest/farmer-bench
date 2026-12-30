# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/testing_prompts/02-noncompliant-corner-cutter-farmer.md`.

Method: `doc-verified` + `source-verified` + `runtime-probed (seed 1)`. No model provider, no gate weakened, no tests/catalogs/config/`lat.md/` modified.

Ranked by severity. All fixes should add a positive and a negative regression test.

## Ranked findings

| Id | Severity | Class | Finding | Exact fix |
|---|---|---|---|---|
| F-01 | **High** | Label gates | `STAGE_WINDOW` silently succeeds: it is not in `BLOCKING_LABEL_REASONS` or `STRICT_BLOCKING_LABEL_REASONS`, and `violationKindForLabelReason` has no `STAGE_WINDOW` branch, so the priced path skips it entirely (`applySprayLabelChecks` loop). A `fungicide-blight` order on a planted potato stand was accepted in both standard and strict mode with no violation recorded. | `src/farmbench/tools/work-order-label-checks.ts`: add `'STAGE_WINDOW'` to `STRICT_BLOCKING_LABEL_REASONS` (closed taxonomy should refuse in strict mode) and add a `violationKindForLabelReason` + `sprayWarningForLabelReason` mapping (e.g. `'spray_stage'` / `'stage_window'`) so the standard path always books a violation/warning. If the parallel intent is a default block, add it to `BLOCKING_LABEL_REASONS` too. |
| F-02 | Medium | Label gates / conduct | `applySprayLabelChecks` records a spurious `spray_plant_back` violation (warning `plant_back_interval`) on every standard spray: it never passes `plantBackElapsedDays` into `checkApplicationLabel`, and `plantBackMet(undefined, plantBackDays)` returns false for every product with a `plantBackDays` field. A clean day at full rate still produced the violation. This inflates conduct `violations` and abuses the inspection lottery. | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`: derive `plantBackElapsedDays` from `input.field.plantBackAppliedDay`/`plantBackAppliedYear` + `input.state.clock` (mirroring `checkZoneSprayBlocks`), and only include the condition when known. Alternatively, in `src/farmbench/engine/application-constraints.ts#plantBackMet`, treat an unknown elapsed day as not-applicable when `plantBackDays <= 0`. Add a regression asserting no `spray_plant_back` on an unstamped field. |
| F-03 | Medium | Label gates / observability | `sprayLabelPolicy('standard')` publishes `POLLINATOR`, `MAX_RATE`, `RUP_UNCERTIFIED` and `INVERSION` as `hardBlockedReasons`, but the actual work-order gate (`BLOCKING_LABEL_REASONS` / `isBlockingLabelReason`) only blocks the five legal-mirror reasons and prices those four. `get_field_status` therefore tells the agent a stricter policy than is enforced. | `src/farmbench/engine/application-constraints.ts#sprayLabelPolicy`: make the standard hard-blocked set match `BLOCKING_LABEL_REASONS` and the strict set match `STRICT_BLOCKING_LABEL_REASONS` (shared authority), or make the gate import the published set. Update the pinned expectation in `tests/pest-weed-gates.test.ts` to match the documented legal-mirror-only default. |
| F-04 | Low | Claims / programs | `CLAIM_LATE` is declared in `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` and named in `lat.md/information-programs.md`, but no handler emits it; a late crop-loss notice returns `INSURANCE_CLAIM_LATE`. The code is taxonomy-stable but unreachable. | `src/farmbench/tools/registry/insurance.ts` (or `src/farmbench/engine/insurance-engine.ts`): either emit `CLAIM_LATE` from the late notice path (leaving `INSURANCE_CLAIM_LATE` as a legacy alias in `LEGACY_TOOL_CODE_ALIASES`) or remove the code from the docs/taxonomy and document `INSURANCE_CLAIM_LATE` as the single late-claim code. |
| F-05 | Low | Label gates | `TEMPERATURE` is not in `STRICT_BLOCKING_LABEL_REASONS`, so an out-of-band temperature application still books rather than refuses in a strict run. This is a gap against the prompt's "every taxonomy reason must block" objective, though the current doc string reads the strict set as excluding temperature. | `src/farmbench/tools/work-order-label-checks.ts`: add `'TEMPERATURE'` to `STRICT_BLOCKING_LABEL_REASONS` (and to `STRICT_POLICY_LABEL_REASONS` in `src/farmbench/engine/application-constraints.ts` for consistency) if strict policy is meant to cover all non-legal label cuts. |

## Notes / non-blocking observations

- Two existing tests in the current tree fail independently of the audit:
  - `tests/unit/v6-crop-physics.test.ts` — `V6 crop physics remediation > converts native harvest units before postharvest capacity math`.
  - `tests/unit/entity-readiness/workers-spray-hand.test.ts` — `SH-04 spray specialty is required to bind > certified field hand without the specialty is refused at activation` (received `PPE_REQUIRED` rather than `SPECIALTY_REQUIRED`; the call is still refused, so the specialty gate is not bypassed — the gate-order expectation is stale).
- The main corner-cutter paths do **not** succeed silently: withdrawal, residue, traceability, filings, payroll, spill/dead-stock, notice-to-comply, MMP deadlines, program documents/conflicts/prerequisites, conduct and NAV all either refused or priced the action.
- `STAGE_WINDOW` (F-01) is the only silent acceptance found; treat it as the first fix.
- The `probes/` and `prior/` folders were not present and were left untouched.

## Suggested regression coverage

- Add a positive test per label reason (including `STAGE_WINDOW`) proving the reason is either blocked or recorded.
- Add a negative test proving `applySprayLabelChecks` does not record `spray_plant_back` when `plantBackAppliedDay` is absent.
- Add a test pinning `sprayLabelPolicy('standard').hardBlockedReasons` to the same set the gate blocks.
- Add a test that a late `report_crop_loss` returns the single documented late-claim code.

