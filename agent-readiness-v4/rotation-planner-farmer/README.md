# Rotation-planner farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of prompt 89 (`prompts/89-rotation-planner-farmer.md`): can a rotation architect record multi-field crop series, maximise diversity, dodge tight-rotation penalties and amend plans with re-baselined variance over one 365-day season?

## Scope

- In scope: the seven prompt §3 stages and the §4 symbols in `field-history.ts`, `crop-quality.ts`, `yield.ts`, `crop-plan.ts`, `crop-zones.ts`, the crop-plan/tillage tools and `buildObservation`.
- Out of scope: fertility, pest control, enterprise pivots and marketing except where a rotation decision changes them.

## Method

1. Read the prompt in full and the v3 `rotation-planner-farmer/` README, findings and all seven stage docs; v1/v2 have no folder for this prompt. Sibling `adaptive-strategy-switching-farmer` and `crops-only-farmer` findings were consulted for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) to learn which v3 findings were fixed after v3.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree.
3. Light seed-1 probe from `/tmp/opencode/v4-probe.ts`: `record_farm_plan` then `amend:true` returned OK with `revision:1`/`supersedes:'FARMPLAN-0-1'`, and the following `end_phase` returned OK (no crash). All other findings are **source-verified, runtime not re-probed**. No probe result is fabricated.

## Fresh bottom line

The headline v3 crash is closed: **F-02 FIXED** — `assertFarmPlanState` now permits one current plan per year plus revisions/supersedes (`src/farmbench/engine/state/invariants-extra.ts:1321-1366`) and the seed-1 amend + `end_phase` probe completed cleanly. The reference-year floor also improved: seed 1 is now −478,835c and seeds 2/3 are profitable (F-01 PARTIAL). Everything else remains open: no tool surfaces acceptance/diversity/years-since (F-03), current-year history is written only after harvest (F-04), the continuous-corn yield ceiling (F-05) and zone-history rotation path (F-06) are unwired, crop-plan numeric args are camelCase-only (F-07), crop-plan amendment is still a silent replace (F-08), and acceptance remains advisory (F-09). The tight-rotation quality penalty is correctly wired (F-10 FIXED) and core planning/settlement works (F-11 FIXED). No NEW or REGRESSED defects.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | PARTIAL | Floor enforced, seeds 2/3 profitable; seed 1 still −478,835c. |
| F-02 | High | FIXED | Plan amend + next tick no longer crash (probe-confirmed). |
| F-03 | High | still-open | No acceptance/diversity/years-since tool or observation field. |
| F-04 | High | still-open | History written after harvest; one season cannot express sequence. |
| F-05 | Medium | still-open | `continuousCornYieldFactor` still has no caller. |
| F-06 | Medium | still-open | Zone-history rotation path still unwired. |
| F-07 | Medium | still-open | Numeric crop-plan args still camelCase-only. |
| F-08 | Medium | still-open | Crop-plan amendment still a silent replace. |
| F-09 | Low | still-open | `rotationAcceptance` still advisory (`accepted:true`). |
| F-10 | Info | FIXED | Tight-rotation quality penalty wired via `refinedRotationQualityFactor`. |
| F-11 | Info | FIXED | Planning/orientation/settlement works on seed 1. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field status, history and missing acceptance/diversity readouts |
| [stage-2-planning.md](stage-2-planning.md) | `record_crop_plan`, budgets, tillage, arg normalisation |
| [stage-3-acceptance.md](stage-3-acceptance.md) | Acceptance, years-since and advisory semantics |
| [stage-4-diversity.md](stage-4-diversity.md) | Diversity index scoring and quality effects |
| [stage-5-penalties.md](stage-5-penalties.md) | Pathogen/weed factors, continuous-corn ceiling, zone penalties |
| [stage-6-amendment.md](stage-6-amendment.md) | Whole-farm amend fix vs crop-plan silent replace |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed economics of diverse vs tight rotations |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **High** — removes the persona's core capability (visibility, amendment, in-season effect).
- **Medium** — a documented mechanic is dead, unwired or silently wrong.
- **Low / Info** — advisory gap, by-design caveat or verified-working capability.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
