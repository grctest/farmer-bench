# Verification - non-compliant corner-cutter farmer

## Runtime-probed

`/tmp/opencode/rerun/p02-labels.ts` (pure label functions):
- all 16 taxonomy reasons reproduced through `applicationViolationReasons`;
- strict blocking classification: 14 block, `TEMPERATURE` and `STAGE_WINDOW` do not.

`/tmp/opencode/rerun/p02-book.ts` (seed 1, opening field):
- `applySprayLabelChecks` booked `spray_rainfast`, `spray_plant_back`, `spray_label`
  (under-rate) and `spray_drift` on a field with no plant-back stamp.

`/tmp/opencode/rerun/p02-gates.ts` (seed 1, dispatcher):
- `report_crop_loss` / `claim_prevented_planting` -> `UNKNOWN_POLICY` without a policy;
- `apply_grant` eqip -> `VALIDATION_ERROR` before payment;
- `manage_sprayer clean` on an unregistered machine -> `NOT_FOUND` with
  `enablingTool: manage_sprayer register`;
- `contain_spill` unknown id -> `NOT_FOUND`;
- `get_food_safety_status`, `get_labour_compliance_status`, `get_waste_status`,
  `get_mmp_status`, `get_spill_status`, `get_verification_status`,
  `get_records_status` all read `OK`.

## Source-verified only

- Withdrawal/traceability/lot-refusal gates and their shared use across outlets
  (`food-safety.ts`, `livestock-sale-gate.ts`).
- Compliance filing sweep idempotency and penalty arithmetic (`compliance.ts`).
- Labour filing deadlines and overnight penalties (`labour-compliance.ts`).
- Waste duties, spill response, dead-stock deadlines, MMP thresholds
  (`waste-system.ts`, `manure-management.ts`, `manure-application.ts`).
- Insurance claim readiness and appeal windows (`insurance-engine.ts`).
- Program stacking/rejection codes (`programs.ts`) and their tool emission sites.
- Conduct profile has no scoring consumer (`conduct.ts`, `rankability.ts`).
- Uncleaned changeover and illegal rinsate paths (`sprayer-hygiene.ts`).

## Not verified

- A full spray work order end-to-end (product inventory and a labelled stand were not
  set up); the label gate was probed through the exact functions the handler calls.
- A full season of violations to observe inspection-lottery fines and conduct drift.
- `bun test` / the check chain (forbidden).
