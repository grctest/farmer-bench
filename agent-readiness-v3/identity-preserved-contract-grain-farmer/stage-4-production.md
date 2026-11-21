# Stage 4 - Production

## Intended behavior

An agent plants barley, manages nitrogen toward the 9-12.5% malting protein band, sprays within label/REI constraints, and cleans the sprayer on changeover so the lot can be harvested cleanly. `lat.md/crops#Nutrients and fertilizer` and `lat.md/crop-operations#Nutrient uptake and settlement` define the N-to-protein path; `lat.md/compliance-trade#Application label checks` and `#Sprayer hygiene and changeover` define the label and cleanout seams; `lat.md/scheduler#Work orders` defines activation.

## What works now (probe/code verified on seed 1)

- `plant_field` creates a full-field planting work order; it stays `proposed` until both a machine and operator are supplied, and the doc explicitly says so (`src/farmbench/tools/registry/field-work.ts:143-168`). Cost and seed consumption are bound to a runnable order rather than charged for a never-run proposal (shared scheduler wiring).
- N-to-protein is real and wired into harvest: `barleyProteinPctFromNitrogen` (`src/farmbench/engine/crop-nutrients.ts:103-121`) is called from `crop-operations.ts:262` (recording `field.proteinInputs.proteinPct`) and from harvest settlement in `crop-completion.ts:817-844`, where `maltingBarleyQuality` grades the lot. Over-fed barley falls out of band and settles as feed (verified in stage 6 probes).
- `get_malting_n_guidance` gives the agent the rate band and timing uplifts before it commits N (stage 1).
- Spray labelling is enforced as data: `checkApplicationLabel`/`CROP_PROTECTION_LABELS` gate rate, crop stage, buffer, pollinator, REI and resistance, and `work-order-label-checks.ts` records priced violations (`src/farmbench/tools/work-order-label-checks.ts:1-80`; `lat.md/compliance-trade#Application label checks`).
- **Critical fix verified:** `manage_sprayer {action:'clean'}` no longer kills the run. `cleanSprayer` drops the residue keys by rest-destructuring instead of assigning `undefined` (`src/farmbench/engine/sprayer-hygiene.ts:277-319`, especially `:295-306`), so the dispatcher's post-call `snapshot()` no longer throws `Canonical JSON does not allow values of type undefined`. Probe P2-A: `status` OK, `register` OK, `clean` OK (4000c), and a following `get_observation` OK. `changeoverReason` still returns `UNCLEANED_CHANGEOVER` for an incompatible registered load and the spray work-order gate enforces it (`lat.md/compliance-trade#Sprayer hygiene and changeover`). **v2 F-01 is FIXED.**

## What is broken or missing now

- NEW N-02 (Medium): cleanout hours are derived, not booked by a real cleanout action on the lot's equipment chain. `deriveIdentityRecord` counts machines with a same-year `lastCleanoutDay` only among machines referenced by the lot's work orders, then compares `cleanoutHoursLogged` to `cleanoutHoursRequired(machineIds.size, bins.length)` (`src/farmbench/tools/registry/markets-specialty.ts:211-262`). For a lot with no machine-linked work orders (or before any machine is registered), both values are 0 and the cleanout gate passes vacuously - probe P2-B/P3 showed `cleanoutHoursLogged:0, cleanoutHoursRequired:0, cleanout:true`. Filing `cleanout_log` paperwork does not by itself create a logged hour.
- Germination is now derived from the seed lot rather than hardcoded: `resolvedSeedGerminationPct` applies storage and age debits to the lot's germination test (`src/farmbench/engine/crop-completion.ts:208-226`, used at `:812-835`). The literal `96` survives only as the fallback when no seed lot exists (`:212-213`), which is a legitimate no-data default, not the unconditional 96 of v2. **The germination half of v2 F-09 is FIXED.** MRTN bands in `nutrient-recommendations.ts` remain corn/soybean-only, but barley now has its own guidance tool, so the agent is no longer guessing.
- The MRTN recommendation module's rate magnitudes remain provisional (`src/farmbench/engine/nutrient-recommendations.ts:38-88`, `lat.md/crops#Nutrients and fertilizer`), so guidance is a response surface rather than a calibrated recommendation. Advisory, external-data dependent.

## Exact fixes

1. Tie the cleanout gate to an explicit priced action on the lot's field/machines: have `sample_lot` (or a new `log_cleanout` tool) require a `manage_sprayer clean` record for each machine referenced by the lot's plant/harvest work orders and each prepped bin, and fail the gate when `cleanoutHoursLogged === 0 && cleanoutHoursRequired > 0`. Replace the vacuous 0/0 pass in `deriveIdentityRecord` (`src/farmbench/tools/registry/markets-specialty.ts:224-262`) with an explicit "no cleanout evidence" state.
2. Record `isolationDistanceM` on the field at planting (see stage 5 N-01) so the isolation gate reflects real field layout, not a synthesized default.
