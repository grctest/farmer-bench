# Verification — routine-procedures farmer

## Evidence classes used

- **source-verified**: read directly from current file/symbol; all stage claims use this class.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; not proof of today's runtime.
- **historical**: prior v6/v4 findings, used as leads only and explicitly refuted where current source differs.
- **runtime-probed**: none. No operator authorization was given for a fixed-seed dispatcher probe; no `bun test`, check chain, CLI, season run or provider was invoked. Runtime behavior is **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail only); opening scenario: default benchmark opening with at least one livestock domain herd; horizon 365 days / 1460 ticks (`lat.md/simulation.md`, `DAYS_PER_CROP_YEAR=365`). No probe was executed under these parameters.

## Symbols directly confirmed present

`TOOL_REGISTRY` (`tools/registry.ts:578`), `availableToolsForState` (:714), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `validateToolArgs` (`runner/tool-validation.ts:39`), `invokeTool` (`runner/dispatcher.ts:832`), `invokeToolCore` (:915), `normalizeToolArgKeys` (`tools/registry-types.ts:325`), `TOOL_ARG_ALIASES` (:242), `fallbackArgKeysFor` (`input-schema-fallbacks.ts:881`), `routineProcedureHusbandry` (`registry-livestock-husbandry.ts:1446`), `ROUTINE_PROCEDURES`, `procedureAllowsSpecies`, `routineOperatorSkill`, `applyRoutineProcedure`, `MAX_PROCEDURES_PER_HERD`, `husbandryProcedureScore`, `ROUTINE_SAFETY_CERTIFICATION`, `COMPLICATION_WITHDRAWAL_DAYS` (`engine/routine-husbandry.ts`), `herdWelfare`, `procedureSaleMultiplier` (`engine/livestock-welfare.ts`), `livestockSaleGate` (`engine/livestock-sale-gate.ts`), enabling tools `manage_workforce`/`train_worker`/`hire_worker`.

## Repo-wide caller searches performed

`procedureSaleMultiplier` → only `observe.ts:48,482`. `followUpDueDay` → only declaration and assignment in `routine-husbandry.ts`. `husbandryProcedureScore` → `livestock-welfare.ts` and `invariants-extra.ts` (cap assertion path). These searches ground RP-01 and RP-02.

## Limits

Filesystem I/O errors intermittently blocked a few reads during parallel-audit activity; every claim recorded here rests on a read or grep that succeeded. No claims are made about unread regions. No arithmetic proving a horizon impossibility was needed for this persona. No runtime success is claimed.
