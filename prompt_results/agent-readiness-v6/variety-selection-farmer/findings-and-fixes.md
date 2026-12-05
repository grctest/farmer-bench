# 56 Findings and fixes (severity-ranked)

No Critical findings. Prior prompt-note items re-derived: **VS-01 still open (High)**; **VS-02 premise stale** — auto-bind exists, defects are description + partial-arg handling (Medium).

## High

### VS-01 — `get_variety_ranking` ranks engine varieties only, from caller-invented GDD/frost numbers, with no field/destination input and no persisted decision
- Evidence: `observe.ts:1590-1615` calls `rankVarieties` (not `rankVarietiesCanonical`); `varieties.ts:198-238` signature has no field/market; canonical defaults exist at `varieties.ts:247-261` and are used only in the `plant_field` response.
- Exact fix: in `src/farmbench/tools/registry/observe.ts` get_variety_ranking invoke, call `rankVarietiesCanonical({cropId, catalog: context?.catalog?.varieties, seed: context?.seed, day: state.clock.day, ...(fieldId ? {field: fieldById} : {})})`; accept optional `fieldId/field_id` and derive frostRisk/remainingGdd from state when caller omits them (echo caller overrides in `assumptions` data); add optional soilClass/water inputs from the named field into expectedYieldFactor (multiply by `soilClassYieldMultiplier` and document it). Persist nothing — but return `basis` naming every input used.
- Regression (+): `get_variety_ranking{crop:corn}` with no numbers on day 120 → OK ranking incl. catalog varieties, `assumptions.remainingGdd` equals `remainingSeasonGddForDay(120)`. Regression (−): unknown crop → `UNKNOWN_CROP`; caller GDD=-5 → `VALIDATION_ERROR` (no ranking from invented invalid input); fieldId unknown → `UNKNOWN_ID`.

### VS-03 — Refuge-programme first order deadlocks: gate voids attestation, demands persisted acres only a successful order writes
- Evidence: `refugeOrderGate` `void attested` + `persistedRefugeAcres` (`input-market.ts:1246-1277`); writer is `seedIdentity` inside `placeInputOrder:849-859`, unreachable when gate fails at `:617-636` (and handler gate in `inputs.ts:327-344`).
- Exact fix: in `refugeOrderGate`, when attested acres are present and no persisted identity exists, evaluate the attestation *for this order* (forward it into the scheduled identity on success) instead of voiding it: if `refugeComplianceMet(attested.acres, attested.total, pct)` return OK with `persistedViaAttestation:true`; keep persisted-first precedence. Alternatively add `record_refuge_acres {fieldId, refugeAcres}` writer tool and name it in `REFUGE_REQUIRED` data — attestation-forwarding is smaller.
- Regression (+): signed refuge programme, first `order_input{refugeAcres:20, refugeTotalAcres:100}` → OK, scheduled identity carries 20/100, delivery lands. Regression (−): attested 10/100 → `REFUGE_SHORTFALL` with required pct, nothing scheduled, cash unchanged; no attestation + no persisted → `REFUGE_REQUIRED` naming the new path.

## Medium

### VS-02 — `plant_field` description claims no auto-bind (false); supplying only one of machine/operator silently discards it
- Evidence: description `field-work.ts:274`; `activateCropWorkOrderCore:2423-2451` binds runnable resources when either id missing (planting passes `requireRunnable:true`).
- Exact fix: rewrite description to "Pass machine_id and operator to bind exactly those; omit both to auto-bind a free capable pair or queue; supplying only one is refused `VALIDATION_ERROR`." In `activateCropWorkOrderCore`, when exactly one id is present and `requireRunnable`, return validation error naming the missing field instead of calling `bindRunnableCropWorkOrder` (or bind honouring the supplied half — refusal is safer and matches the existing non-runnable branch).
- Regression (+): omit both, free planter+operator → active/reserved order, seed charged once. Regression (−): only `machine_id` → `VALIDATION_ERROR` fields=[operator], no order persisted, no seed charged.

### VS-04 — Default planting waives refuge: gate runs only if caller passes `refugePolicy:'strict'`
- Evidence: `registry-work-order-planting.ts:1405-1434`; non-strict `seedOrderRefugeCheck` trusts caller numbers (`input-market.ts:359-371`); short-attested orders still schedule+deliver (`:929-949`).
- Exact fix: derive policy from state — if a signed refuge programme covers the seed SKU (same predicate as `refugeRequirementForSeedProduct`), run the gate regardless of caller policy; echo `refugePolicy` in ignoredArgs when it disagrees. Keep strict opt-in for non-programme trait seed.
- Regression (+): programme-covered SKU, no refugePolicy arg, persisted shortfall → `REFUGE_SHORTFALL` at planting. Regression (−): non-programme ordinary seed, no arg → planting proceeds as today.

## Low

### VS-05 — `compactionUplift` docstring says "never a settlement input" while planting completion persists it into field compaction
- Evidence: `soil-grading.ts:125-135` vs `crop-completion.ts:1147-1170`.
- Exact fix: correct the docstring to state the persisted-uplift path (completion) vs advisory projection path (readouts), or remove uplift from the persisted write. Documentation fix preferred (behaviour is bounded ≤0.25).
- Regression (+): doc-only change, no behaviour test needed beyond existing compaction tests. Regression (−): n/a — guard with existing `soil-grading` unit tests unchanged.

### VS-06 — Planted variety id does not survive into the stand
- Evidence: completion folds variety into numeric traits (`crop-completion.ts:825,1065-1096`); no `varietyId` on stand read in `get_field_status`.
- Exact fix: add optional `varietyId` to `CropStand` (phenology.ts), set from `effectData.varietyId` in `createCropStand` call, publish in `get_field_status` stand block.
- Regression (+): plant corn-115rm → field status shows varietyId corn-115rm through harvest. Regression (−): unnamed planting → `varietyId` absent/null, valuation unchanged.

## Proposed suites (not run)
`tests/unit/agent-readiness-v6-variety-ranking.test.ts`, `-variety-refuge-order.test.ts`, `-variety-plant-bind.test.ts` with the pairs above via `invokeTool`, seed 1.
