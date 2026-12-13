# Flower cutting crew verification

## Fixed evidence setup

- Seed: `42`
- Ruleset: `realism_v1` (the only ruleset)
- Opening scenario: canonical standard opening (`CANONICAL_OPENING_ID`, empty seed)
- Horizon: 365 days / 1,460 ticks
- Runtime: **not re-probed** - no dispatcher probe, model call or test suite was run in this unattended batch.

## Method

Source-only audit: the non-test `lat.md/` corpus, root `README.md`/`CHANGELOG.md`, then registry -> schema/availability -> handler -> engine -> scheduler/Night -> observation -> ledger/invariants for the flower cutting crew. `rg` is unavailable here, so the built-in grep tool was used.

## Verified (source-verified)

- `flower_cutter` **is** in `WORKER_SPECIALTIES` (`workforce.ts:44`, minSkill 0.6) - correcting the prompt's stale "no flower-cutting specialty" premise.
- `cut_flowers` is a registered `WorkOrderOperation` (`scheduler/work-orders.ts:93`) and maps to `flower_cutter` (`scheduler/index.ts:267`), but every harvest order is created with operation `harvest` (`registry-work-order-harvest.ts:573-580`), which maps to `machine_operator` (`index.ts:257`) - FCC-01.
- `postFlowerCutLabour` (`labor.ts:235-330`) checks employed, `cut_gloves` PPE, published rate and shift cap; it does not check specialty, skill or `workerAvailable`; `workerSkillFactor` is not used in the flower completion - FCC-02.
- `applyFlowerHarvestCompletion` ignores the posting refusal, posts cash, mints the lot and advances the cut - FCC-03 (`crop-completion.ts:1510-1660`).
- No synchronous heat/safety roll at the cut - FCC-04.
- `flower_cut` is absent from `TASK_KINDS` and `CARE_TASKS`, so the chore/care maps cannot fire - FCC-05.
- Two 12/8 h/ac authorities: `capacity.ts#HAND_HARVEST_LABOUR` and `labor.ts#FLOWER_CUT_HOURS_PER_ACRE` - FCC-06.
- Custom-crew booking (`harvest-logistics.ts:117-190`) plus the per-cut wage posting charge the same hand-cut labour - FCC-07.
- `flowerCutHoursForAcres` saturates at 24 h on one worker - FCC-08.
- The `flowerCutLabour` seam has no invariant - FCC-09.
- Owner labour is explicitly unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`, `labor.ts:479,619-624`) and owner cut hours are not recorded on the day seam (`recordOperatorHoursWorked` no-ops for `W-owner`, `labor.ts:565-567`).
- PPE/filings are real: `PPE_PROFILES` includes `cut_gloves`, `flowerCutPPEStocked` exists, `buy_ppe` and `file_labour_compliance` are registered, and `advanceLabourComplianceNight` prices late filings.

## Not verified

- Live dispatcher success of hire -> assign -> crew booking -> harvest -> payroll over 365 days.
- Realized crew profitability (reference-year figures are unprofitable on every seed and are not evidence about this crew).
- Second-season persistence beyond structural state carry within one run.

## Queries used

- grep: `'cut_flowers'` over `src/farmbench`; `flower` over worker/task/care modules; `workerSkillFactor`, `FLOWER_CUT_HOURS_PER_ACRE`, `postFlowerCutLabour`, `flowerCutPostingKey`, `bookCustomCrew`, `handHarvestLabourRequirementForCrop`, `ownerLaborCostCents`, `flowerCutPPEStocked`, `flowerCutLabour`.
- Direct reads: `workforce.ts` (39-133, 1140-1185), `scheduler/index.ts` (250-360, 930-955), `scheduler/work-orders.ts` (75-115), `registry-work-order-harvest.ts` (150-200, 240-330, 560-660), `labor.ts` (1-100, 160-370, 470-640), `crop-completion.ts` (1510-1660), `crop-completion-harvest.ts` (1250-1275), `labour-compliance.ts` (20-70, 130-250), `harvest-logistics.ts` (110-200), `task-assignments.ts` (55-180, 340-480), `care.ts` (20-60), `foundation-seams.ts` (79-105), `equipment.json` (flower_cutter row).

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: the prior flower-cutting-crew audit was read for finding ids only; every disposition was re-derived from current source (all six FCC items and NEW-01 still present; the specialty now exists).

## Environment limitations

None encountered: the workspace mount was readable throughout (no EIO).

## Verdict

Technical support: **Partially functional** (Critical: FCC-03; High: FCC-01, FCC-02). Economic result: **Not verifiable** from source alone.
