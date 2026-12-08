# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No dispatcher probe authorized; `bun test`, the check chain, a model provider and the lat CLI were not run.

## Verified (source-verified)

- Active domains/capability map/assertion: `src/farmbench/engine/active-domains.ts:11,49,110`.
- Fixed canonical system set: `src/farmbench/engine/tick.ts:33`; `src/farmbench/engine/systems.ts:142`.
- Plan tools and engine: `tools/registry/farm-plan.ts:22,64`; `engine/farm-plan.ts`.
- Carry-over resume: `engine/scheduler/carry-over.ts:207,640`; callers `engine/scheduler/index.ts:1646,1750`; tools `tools/registry/scheduler.ts:1158,1232,1294`.
- Exit tool: `tools/registry/diversification.ts:645`; livestock branch `665-677`; apiary branch `678-697`.

## Not verified

- Runtime reachability of each pivot on seed 42 and any post-switch profit (runtime).
- That a newly materialized field/worker is usable the same day (runtime).
- Exact schema text for every pivot tool (not re-read).

## Queries used

- `grep "retire_enterprise|retireEnterprise" src/farmbench`
- `grep "setResumeConditions|autoResumeDecision" src/farmbench`
- `grep "CANONICAL_SYSTEM_ORDER|export function activeDomains|..." src/farmbench/engine`
- `grep "record_farm_plan|get_farm_plan_variance|set_resume_conditions|..." src/farmbench/tools/registry`

## Evidence summary

Technical support: pivots are reachable and additive; exit path partially functional. Economic result: not established.

## Enhancement pass

Re-verified against current source (read-only; no bash, no tests, no dispatcher):

- F15-02: `tools/registry/diversification.ts:665-677` (livestock branch) vs
  `:678-697` (apiary branch); the tool description still promises removal of
  "assets and records" (649-651). Confirmed; fix improved because the apiary
  branch only flips contract status and posts no settlement.
- F15-01: `engine/scheduler/carry-over.ts:207,640`; callers
  `engine/scheduler/index.ts:1646,1750`; tools
  `tools/registry/scheduler.ts:1158,1232,1294`. Resolved claim holds.
- F15-03: `engine/tick.ts:33`; `engine/systems.ts:142,163`. Resolved claim holds.

Not re-verified: runtime pivot reachability on seed 42, same-day usability of
new fields/workers, post-switch profitability - runtime not re-probed.

Queries/reads: `carry-over.ts` and `scheduler/index.ts` symbol grep;
`tick.ts` `CANONICAL_SYSTEM_ORDER`; `systems.ts` `standardSystemNames`;
`diversification.ts` 560-878; `registry/scheduler.ts` tool-name grep.

Evidence classes this pass: source-verified for the dispositions;
committed-artifact 0; runtime-probed 0; historical 0.
