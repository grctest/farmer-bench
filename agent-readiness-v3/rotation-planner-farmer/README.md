# Rotation-planner farmer — agentic readiness audit (v3)

## Scope

This folder audits whether a **rotation architect** agent can run a full 365-day season end-to-end through FarmBench's public tool surface: recording multi-field, multi-season crop series, checking history before planting, maximising diversity, dodging tight-rotation penalties, and amending plans with re-baselined variance when reality intrudes. The lens is rotation sequence only; fertility, pests, marketing, enterprise pivots, home life and succession are out of scope (`prompts/89-rotation-planner-farmer.md` §5).

This is a **fresh re-analysis** of the current tree. There is no `agent-readiness/rotation-planner-farmer/` (v1) or `agent-readiness-v2/rotation-planner-farmer/` (v2) folder to copy. Every claim below was re-derived from current `lat.md/`, current `src/`, and fixed-seed (`1`) dispatcher probes.

## Method

- Read all non-test `lat.md/*.md` docs plus the root `README.md`, excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/`. Priority docs: `lat.md/land-water`, `lat.md/crops`, `lat.md/crop-operations`, `lat.md/finance`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/tools`, `lat.md/simulation`, `lat.md/spatial-realism`, `lat.md/architecture`.
- Probed seed `1` through the public path `createRun` → `createSession` → `invokeTool` (no live model provider), plus `listTools()` (401 tools). Probes covered orientation reads, crop-plan/farm-plan filing and amendment, plant → mature → harvest work orders, a full 365-day advance, and direct evaluation of the rotation helpers with crafted four-season histories.
- Verified every named source symbol in section 4 of the prompt against the current tree; all cited `src/<path>:<line>` values were checked on the current files.
- Wrote documents only; no source, `lat.md/`, `CHANGELOG.md` or other folder was modified. No emojis used.

## Fresh bottom line

The rotation tech tree is **partially live but cannot deliver the strategy's edge within the scored 365-day year**.

What works now (verified): bounded field history is recorded at harvest (`crop-completion.ts#withFieldHistory` calls, lines 1037/1060); the tight-rotation quality penalty genuinely reaches daily crop quality through `refinedRotationQualityFactor` wired into `agronomy.ts:1002` (four-year corn scores 0.78 vs a diverse series 1.02); `record_crop_plan`, `get_field_budget`, `set_tillage_system` and `get_field_status` all work on seed 1; plant/harvest work orders settle and write one `fieldHistory` entry.

What breaks now:

1. **NEW, High — plan amendment with re-baselined variance is unusable.** `record_farm_plan` with `amend:true` returns OK but appends a second plan for the same year; `assertFarmPlanState` rejects duplicate `yearIndex` and the next phase tick throws `TypeError: farm plan FARMPLAN-0-2 is invalid`. Probe-confirmed hard crash (`src/farmbench/engine/state/invariants-extra.ts:1325`, `src/farmbench/engine/farm-plan.ts:110-118`). Crop plans have no variance/amend path at all.
2. **still-open, High — no rotation readouts.** No tool surfaces `rotationAcceptance`, `rotationDiversityIndex` or years-since. `get_field_status` returns only the raw `fieldHistory` sequence; `buildObservation`'s `FieldObservation` carries no history. The agent cannot see acceptance/diversity before planting.
3. **still-open, High — sequence is cosmetic in one season.** History is appended *after* harvest at the same `yearIndex`; the scored crop's own quality never sees its rotation history, and the reference seed-1 year harvests exactly one lot. Multi-season sequence requires multi-year runs outside the 365-day score.
4. **still-open, Medium — continuous-corn yield ceiling is dead.** `continuousCornYieldFactor` (5–15%) is exported but never called by harvest/yield settlement.
5. **still-open, Medium — zone-history rotation path is not wired.** `field.zoneHistories` is never written by gameplay; `zonedRotationPenaltyFactor` returns 1 on standard and unrealised zone fields.
6. **NEW, Medium — `record_crop_plan` numeric args are camelCase-only**; snake_case keys silently become 0 with no error.
7. **still-open, Critical (context) — no profitable season.** Published seed-1 baseline: opening NAV $265,860.00 → terminal $209,514.06, profit **−$56,345.94**. Fixed-cost calibration, not a local sequencing bug.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | still-open | No profitable seed-1 365-day season (profit −$56,345.94); external calibration. |
| F-02 | High | NEW | `record_farm_plan amend:true` appends a same-year plan and crashes the next tick (probe-confirmed). |
| F-03 | High | still-open | No tool surfaces acceptance/diversity/years-since; only raw history is visible. |
| F-04 | High | still-open | Rotation history is written at harvest after settlement; one-season runs cannot express sequence. |
| F-05 | Medium | still-open | `continuousCornYieldFactor` dead; continuous-corn ceiling never reaches yield. |
| F-06 | Medium | still-open | Zone-history rotation helpers unwired into field quality (`zoneHistories` never written). |
| F-07 | Medium | NEW | Crop-plan numeric args are camelCase-only; snake_case silently yields a zero budget. |
| F-08 | Medium | still-open | Crop-plan "amendment" is a silent replace with no supersedes/revision/variance. |
| F-09 | Low | still-open | `rotationAcceptance` always returns `accepted:true` (advisory only, by design). |
| F-10 | Info | FIXED | Tight-rotation quality penalty is correctly wired via `refinedRotationQualityFactor` in `agronomy.ts:1002` (probe-verified). |
| F-11 | Info | FIXED | History recording, crop plan/budget, tillage tool, plant/harvest settlement and 1460-tick clock all work on seed 1 (probe-verified). |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — field status, field/zone history, and the missing acceptance/diversity readouts.
- [stage-2-planning.md](stage-2-planning.md) — `record_crop_plan`, `cropPlanBudget`, `get_field_budget`, `set_tillage_system`, arg-normalisation gap.
- [stage-3-acceptance.md](stage-3-acceptance.md) — `rotationAcceptance`, years-since, "accepted" semantics, zone acceptance.
- [stage-4-diversity.md](stage-4-diversity.md) — `rotationDiversityIndex` scoring and its quality effects.
- [stage-5-penalties.md](stage-5-penalties.md) — pathogen/weed factors, continuous-corn ceiling, zone-aware penalty reaching quality.
- [stage-6-amendment.md](stage-6-amendment.md) — crop-plan replace vs whole-farm `amend:true` crash and re-baselined variance.
- [stage-7-profit.md](stage-7-profit.md) — whether a fixed-seed year rewards diversity and punishes tight rotations.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **Critical** — breaks the run or blocks the strategy end-to-end for every seed.
- **High** — removes the persona's core capability (rotation visibility, amendment, in-season effect).
- **Medium** — a documented mechanic is dead, unwired, or silently wrong.
- **Low / Info** — advisory gap, by-design caveat, or verified-working capability recorded for completeness.

*Status values: **NEW** = discovered in this fresh audit; **still-open** = present in current code with no fix; **FIXED** = re-verified working in the current tree.*
