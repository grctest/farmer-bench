# Flower cutting crew verification

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe authorized; harness not run).

## Verified (source-verified)

- `flower_cutter` specialty exists (`src/farmbench/engine/workforce.ts:34`).
- Per-cut hours exist (`src/farmbench/engine/labor.ts:19`, `:26`, `:193`; `src/farmbench/engine/labor-system.ts:567`).
- `cut_flowers` is a work-order operation and maps to `flower_cutter` (`src/farmbench/engine/scheduler/work-orders.ts:93`, `src/farmbench/engine/scheduler/index.ts:258`).
- The real flower harvest is created as `harvest` (`src/farmbench/tools/registry-work-order-harvest.ts:577`).
- `postFlowerCutLabour` gates on employed + `cut_gloves` + shift cap, not specialty (`src/farmbench/engine/labor.ts:233`).
- Completion falls back to a cash charge and still completes (`src/farmbench/engine/crop-completion.ts:1595`).
- `cut_gloves` PPE exists (`src/farmbench/engine/labour-compliance.ts:154`).
- Fatigue/overtime/recovery are live (`src/farmbench/engine/labor.ts:163`, `:171`, `:323`).

## Not verified

- Live dispatcher success of a flower harvest across a season.
- Whether heat/injury would occur on an actual cut (no runtime probe).
- Crew profitability for any seed.

## Prompt-premise drift

The prompt states "no flower-cutting specialty and no per-cut crew booking for a flower cut". Current source contradicts this: both exist. The audit therefore records the specialty and per-cut hours as resolved and focuses on the wiring defects (FCC-01..FCC-03).

## Queries used

- `rg "WORKER_SPECIALTIES|workerSkillFactor|SPECIALTY_FOR_OPERATION|WORK_ORDER_OPERATIONS|cut_flowers|flower_cut"`
- `rg "'cut_flowers'" src`
- `rg "HAND_HARVEST_LABOUR|handHarvestLabourRequirementForCrop"`
- `rg "FLOWER_CUT_HOURS_PER_ACRE|flowerCutBookedHours|flowerCutHoursForAcres"`
- `rg "SKILL_REQUIRED_FOR_CARE_TASK|SPECIALTY_FOR_CARE_TASK"`
- direct reads of `workforce.ts`, `labor.ts`, `labor-system.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `crop-completion.ts`, `registry-work-order-harvest.ts`, `labour-compliance.ts`.

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied upon.

## Verdict

Partially functional (technical support). Economic result: not verifiable from source alone.

## Enhancement pass

- **Re-verified (source-verified):**
  - FCC-01: `registry-work-order-harvest.ts:575-580` (operation `harvest`), `scheduler/index.ts:248`,
    `:258`, `:344-349`.
  - FCC-02: `labor.ts:233-271` (employed + PPE + shift cap only; no specialty/skill/`workerAvailable`).
  - FCC-03: `crop-completion.ts:1595-1648` (cash fallback then lot minted and cut counter advanced).
  - FCC-04: `labor.ts:272-282` vs Night-only heat/safety `labor-system.ts:254`, `:797-810`.
  - FCC-05: `workforce.ts:93-123`; `care.ts:22-39`; rejection at `animal-care.ts:377-383`, map read at `:432`.
  - FCC-06: `capacity.ts:180-193` vs `labor.ts:19-22`.
- **New:** NEW-01 (Medium) - `flowerCutPostingKey` is `crop:year:cut` without the field, so two fields of
  the same flower crop at the same cut number share one posting (`labor.ts:210-216`, `:243-245`;
  `crop-completion.ts:1518-1529`).
- **Corrected:** none; no original severity changed.
- **Invalidated:** none.
- **Could not re-verify:** runtime cut success, heat/injury on a real cut, crew profitability.
- **Queries used:** grep for `cut_flowers`, `FLOWER_CUT`, and direct reads of `labor.ts`,
  `labor-system.ts`, `crop-completion.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`,
  `scheduler/work-orders.ts`, `workforce.ts`, `care.ts`, `animal-care.ts`,
  `registry-work-order-harvest.ts`.
- **Evidence-class summary:** source-verified for all re-checks; committed-artifact none;
  runtime-probed none; historical none relied upon.
