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
