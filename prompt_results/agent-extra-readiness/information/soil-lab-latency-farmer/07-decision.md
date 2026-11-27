# Stage 7 — Decision

## Question

Does the completed nitrate credit change a real `fertilise_field` nitrogen rate?

## Intended contract

`lat.md/precision-agronomy.md#Soil testing:17-24` and `lat.md/information-programs.md#Information dating:47-54`: a completed test's nitrate credit should be usable in a real N decision, not just displayed.

## Evidence

- **Source-verified:** `src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band:716-808` subtracts `nitrateCreditLbAc` from the MRTN min/max (`:768-775`) and sets `adjustmentsApplied:['soil_test_nitrate']` only when the credit is non-zero (`:805-808`). This is an advisory band read; the agent must carry the number into `fertilise_field`.
- **Source-verified:** `src/farmbench/tools/registry/field-work.ts#fertilise_field` → `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder:422-446` reads `rate_lb_ac`/`rateLbPerAcre`. Schema/handler key agreement was already audited in sibling folders; I did not re-probe rate keys here.
- **Runtime-probed (blocker):** my probe called `get_corn_mrtn_n_rate_band` with only `field_id` and got `VALIDATION_ERROR field='previous_crop'`; the tool requires `previousCropId` (`observe.ts:661-671`). No observed rate delta is claimed. The credit branch is source-verified only.
- **Source-verified:** no direct `soilTestNitrateCredit` call exists in the `fertilise_field` handler or work-order builder; the linkage is agent-mediated through the advisory band.

## Verdict

**Advisory-only, source-verified.** The credit can change the band the agent reads, but nothing in the fertilisation path consumes the test record directly, and my probe did not reach a real rate. Finding F4 in [findings-and-fixes.md](findings-and-fixes.md).
