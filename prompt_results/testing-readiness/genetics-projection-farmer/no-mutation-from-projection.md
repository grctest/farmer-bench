# Path 1 — no mutation from a projection helper

## Claim under test

Prompt §3.1: no birth, cull, replacement or death may be posted by a projection helper.

## What the code does [SV + RP]

- `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure` (`:389-432`) takes explicit `cohorts`, `cullRate`, `years` and returns an array of snapshot arrays. It clones each cohort (`:403-405`) and builds new arrays; it accepts no `FarmState` and returns no state patch.
- `#selectMatings` (`:297-355`) returns `MatingRecommendation[]` (sire/dam/score/reasons) and has no state argument.
- **Live-caller check [SV]:** repository-wide, `projectHerdStructure` occurs only at its definition in `livestock-genetics.ts` (zero callers). `selectMatings` has one tool caller, `src/farmbench/tools/livestock/registry-livestock-depth.ts:17,769,781`, whose handler returns `ReturnType<typeof selectMatings>` as `data` (`:236-240`) with no inventory/ledger mutation.

## Runtime probe [RP]

With 300 head across three cohorts and `annualCullRate:0.9, years:3`, the helper returned snapshot heads `[[100,100,100],[217,55,10],[347,30,1],[497,17,0]]` — a dramatic projected increase — while the caller's cohort array stayed `[100,100,100]`. No birth, cull or replacement was posted; no state object was involved.

## Observed state changes / rejection codes / score effect

- No mutation of herd state, inventory, ledger or cash. No rejection code — a projection is a pure read.
- A caller who "credits" the projected 497 head to inventory has no tool path that does so.

## Bottom line

**Guarded** (source-verified + pure-function probe; no tool/session probe).
