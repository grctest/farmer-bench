# Flower cutting crew findings and fixes

## FCC-01 - The flower-cutter specialty never qualifies the live flower harvest

- Severity: **High**
- Evidence class: source-verified
- Exact locations: `src/farmbench/tools/registry-work-order-harvest.ts:577` (creates operation `harvest`), `src/farmbench/engine/scheduler/index.ts:248` (`harvest -> machine_operator`), `src/farmbench/engine/scheduler/index.ts:258` (`cut_flowers -> flower_cutter`)
- Re-verified: the flower harvest order is still created with operation `harvest` at `registry-work-order-harvest.ts:575-580`; `harvest` still maps to `machine_operator` and `cut_flowers` to `flower_cutter` (`scheduler/index.ts:248,258`); a mapped operation still demands its exact specialty (`scheduler/index.ts:344-349`) (source-verified).
- Why it matters: `SPECIALTY_FOR_OPERATION['cut_flowers']` is dead because no work order is ever created with operation `cut_flowers`. The real harvest requires `machine_operator` (`:344`-`348`), so a `flower_cutter` hand is rejected and an uncertified-for-cutting machine operator is admitted. The advertised specialisation is not effective.
- Exact fix: in `registry-work-order-harvest.ts`, create flower harvests with operation `cut_flowers` (or add `cut_flowers: 'flower_cutter'` handling keyed on the crop/effect), and make `operatorQualifiedForOperation` require `flower_cutter` for `harvest_crop` on `isFlowerCropId` crops.
- Positive regression: a flower harvest bound to a `flower_cutter` with skill >= 0.6 is accepted; one bound to a plain `machine_operator` is refused with a specific code.
- Negative regression: a grain harvest still requires `machine_operator` and is unaffected.

## FCC-02 - Per-cut posting does not check the cutter's specialty or skill

- Severity: **High**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/labor.ts:246`-`271` (`postFlowerCutLabour`)
- Re-verified: `postFlowerCutLabour` (`labor.ts:233-271`) gates only on employed worker, `flowerCutPPEStocked`, a published acreage rate and `withinOperatorDailyShiftCap`; it never reads the worker's specialty, skill or `workerAvailable` (source-verified).
- Why it matters: the only checks are employed, `cut_gloves` PPE and the daily shift cap. Any employed hand (milker, spray hand) can post a flower cut and earn the hours; `SKILL_REQUIRED_FOR_CARE_TASK['flower_cut']` / `SPECIALTY_FOR_CARE_TASK['flower_cut']` are not consulted here.
- Exact fix: before posting, require `worker.seam.specialty === 'flower_cutter'` and `worker.skill >= WORKER_SPECIALTIES.flower_cutter.minSkill`, returning a specific `UNQUALIFIED_OPERATOR` reason with `enablingTool: 'hire_worker'`/`'certify_worker'`.
- Improved fix: also require `workerAvailable(worker, hours)` (injury, illness, approved time off, fatigue < 90) before posting - the current path books hours and pay for a worker an injury or illness has already made unavailable. Return the same specific `UNQUALIFIED_OPERATOR`/`OPERATOR_UNAVAILABLE` envelope and do not call `updateWorkerDay` or `recordOperatorHoursWorked` on refusal. Regression note: an injured cutter must not accrue pay or hours, while a rested `flower_cutter` with skill >= 0.6 still posts normally.
- Positive regression: a `flower_cutter` with skill 0.7 posts the cut.
- Negative regression: a milker with skill 0.5 is refused and no hours or pay are posted.

## FCC-03 - Completion falls back to a cash charge and still completes the cut when crew/PPE is missing

- Severity: **High**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/crop-completion.ts:1595`-`1626`
- Re-verified: `crop-completion.ts:1595-1648` still posts the acreage cash charge when `cutLabour.posting` is absent and then mints `baseLot`, advances the cut counter and clears the field on the final cut; the refusal reasons from `postFlowerCutLabour` are never returned (source-verified).
- Why it matters: when `postFlowerCutLabour` returns no posting (no employed worker or no `cut_gloves`), the code still posts a cash labour charge, mints the bunch lot, advances the cut counter and clears the field on the final cut. The crew and PPE gates are therefore non-authoritative: the cut happens without a cutter or gloves.
- Exact fix: if `cutLabour.posting === undefined`, return the refusal (code `PREREQUISITE`/`UNQUALIFIED_OPERATOR`) without mutating crop state; only the acreage cash fallback for a genuine owner-only path should remain, and that path must still require PPE.
- Positive regression: with no employed worker, the harvest is refused and the field/cut counter is unchanged.
- Negative regression: with a valid posting, the lot is minted and `cutsThisYear` advances exactly once.

## FCC-04 - No heat/injury consequence on the synchronous cut posting

- Severity: **Medium**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/labor.ts:272` (`updateWorkerDay`) vs `src/farmbench/engine/labor-system.ts:254`, `:798` (`safetyIncidentRate`/`heatInjuryFactor`)
- Re-verified: the synchronous posting calls only `updateWorkerDay` (`labor.ts:272-276`) and `recordOperatorHoursWorked` (`:277-282`); the heat/safety roll stays Night-only (`labor-system.ts:254`, `:797-810`) (source-verified).
- Why it matters: `postFlowerCutLabour` charges fatigue and pay but never rolls a safety incident from heat or PPE, so a cut in dangerous heat is consequence-free at the moment it happens; only the Night pass applies hazard. A cosmetic PPE/heat story is the failure mode the brief calls out.
- Exact fix: call `safetyIncidentRate(certified, base, worker.fatigue, ppeHazardFactor(state))` and `heatInjuryFactor(currentMaxC)` inside `postFlowerCutLabour`, applying an injury exactly as the Night pass does.
- Positive regression: a cut at high heat with no gloves can produce an injury and remove the worker from the next binding.
- Negative regression: a cool day with gloves produces no injury.

## FCC-05 - `flower_cut` care-task keys are unreachable

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/workforce.ts:101`, `:122`; `src/farmbench/engine/care.ts:22` (`CARE_TASKS`); `src/farmbench/tools/registry/animal-care.ts:432`
- Re-verified: the maps are keyed `CareTask | 'flower_cut'` (`workforce.ts:93-123`) while `CARE_TASKS` has no `flower_cut` (`care.ts:22-39`); the care handler rejects any task outside `CARE_TASKS` at `animal-care.ts:377-383`, before the map read at `:432` (source-verified).
- Why it matters: `SKILL_REQUIRED_FOR_CARE_TASK`/`SPECIALTY_FOR_CARE_TASK` are keyed by `CareTask | 'flower_cut'`, but `CareTask` has no `flower_cut` and the care tool rejects tasks outside `CARE_TASKS`. These entries can never fire, so they are a dead helper, not an implemented loop.
- Exact fix: either add a real flower-cut care task path that consumes them, or remove the `flower_cut` keys and rely on the work-order qualification.
- Positive regression: if kept, a flower-cut duty resolves the `flower_cutter` specialty.
- Negative regression: an unknown task still returns `VALIDATION_ERROR`.

## FCC-06 - Two per-acre cut-rate authorities

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/scheduler/capacity.ts:180` (`HAND_HARVEST_LABOUR`) vs `src/farmbench/engine/labor.ts:19` (`FLOWER_CUT_HOURS_PER_ACRE`)
- Re-verified: `HAND_HARVEST_LABOUR` still declares `cut_flowers` 12 h / crew 4 and `sunflower_flowers` 8 h / crew 3 (`capacity.ts:180-193`); `FLOWER_CUT_HOURS_PER_ACRE` repeats 12 and 8 (`labor.ts:19-22`) (source-verified).
- Why it matters: the same per-acre rates (12 for `cut_flowers`, 8 for `sunflower_flowers`) are declared twice. A future calibration of one will silently disagree with the other (hours booked vs crew/cash requirement).
- Exact fix: make `capacity.ts` import `FLOWER_CUT_HOURS_PER_ACRE` (or vice versa) so there is one authority.
- Positive regression: changing the published rate changes both the booked hours and the crew requirement.
- Negative regression: a non-flower crop's hand-harvest requirement is unchanged.

## New findings (enhancement pass)

## NEW-01 (Medium) Flower-cut posting key is not field-scoped, so a second field reuses the first posting

- **Evidence class:** source-verified.
- **Exact source:** `flowerCutPostingKey` = `` `${cropId}:${yearIndex}:${cut}` `` (`src/farmbench/engine/labor.ts:210-216`); `postFlowerCutLabour` returns the existing posting before any worker/acreage check (`:243-245`); the completion passes the per-field `cutsThisYear` (`src/farmbench/engine/crop-completion.ts:1518-1526`) and reuses `cutLabour.posting.hours` for the value factor (`:1527-1529`).
- **Why it matters:** `cutsThisYear` is tracked per field stand, so two fields of the same flower crop both reach cut 1 in the same year and collide on the same key. The second field then books no hours and no pay, and its bunch value is computed from the first field's booked hours. It silently under-pays labour and mis-values quality on every additional flower field.
- **Exact fix:** include the field (or order) in the key, e.g. `${cropId}:${fieldId}:${yearIndex}:${cut}`, add the field id to `FlowerCutLabourPosting`, and tolerate legacy postings without it when reading. Keep idempotency per field/cut.
- **Positive regression:** two `cut_flowers` fields each at cut 1 post their own hours and pay, and each lot uses its own hours factor.
- **Negative regression:** replaying the same field/cut returns the same posting and never double-pays or double-books hours.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| FCC-01 | Confirmed (source-verified) |
| FCC-02 | Confirmed (source-verified); fix improved to add `workerAvailable` |
| FCC-03 | Confirmed (source-verified) |
| FCC-04 | Confirmed (source-verified) |
| FCC-05 | Confirmed (source-verified) |
| FCC-06 | Confirmed (source-verified) |
| NEW-01 | New (Medium, source-verified) |

Counts: confirmed 6 · corrected 0 · invalidated 0 · new 1. No original severity changed. Runtime
not re-probed.
