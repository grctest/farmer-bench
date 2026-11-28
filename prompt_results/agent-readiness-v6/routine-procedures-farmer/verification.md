# Verification — routine-procedures farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` symbol on 2026-11-28; all stage claims use this class.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; baseline lens set; dated evidence, not proof of today's runtime.
- **historical**: prior v6/v4 findings used only as leads; explicitly resolved where current source differs.
- **runtime-probed**: none. No operator authorization for a fixed-seed dispatcher probe; no `bun test`, check chain, CLI, season run or provider was invoked. Runtime behavior is **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail only); opening: default benchmark livestock opening with at least one herd; horizon 365 days / 1460 ticks. No probe executed.

## Symbols directly confirmed present

`TOOL_REGISTRY` / `availableToolsForState:714` / `providerVisibleTools:736` / `exportToolSchemas:802` (`tools/registry.ts`); `validateToolArgs` (`runner/tool-validation.ts:39`); `invokeTool:835` / `invokeToolCore:918` (`runner/dispatcher.ts`); `normalizeToolArgKeys` (`tools/registry-types.ts:325`); `routineProcedureHusbandry` (`registry-livestock-husbandry.ts`, action table :1664-1668); `ROUTINE_PROCEDURES`, `procedureAllowsSpecies:95`, `routineOperatorSkill`, `routineProcedureQualified:152`, `applyRoutineProcedure`, `MAX_PROCEDURES_PER_HERD`, `husbandryProcedureScore:174`, `ROUTINE_SAFETY_CERTIFICATION:109` (`engine/routine-husbandry.ts`); `herdWelfare`/`procedureSaleMultiplier:226` (`engine/livestock-welfare.ts`); `livestockSaleGate` (`engine/livestock-sale-gate.ts`); enabling tools `manage_workforce`/`train_worker`/`hire_worker`.

## Repo-wide caller searches performed

`procedureSaleMultiplier` → only `observe.ts:54,486,492` (grounds RP-01). `followUpDueDay` → only `routine-husbandry.ts:19,268` (grounds RP-02). `husbandryProcedureScore` → `livestock-welfare.ts:15,190,230` (confirms prior gap resolved).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic was needed. No runtime success claimed.
