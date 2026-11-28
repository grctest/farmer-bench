# Verification — milk-component and SCC farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` symbol on 2026-11-28; all stage claims use this class.
- **committed-artifact**: `README.md:3`; baseline lens 18 (cash delta 55910, seed 3); dated evidence.
- **historical**: prior MC-02 used as a lead and explicitly resolved.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); opening: default benchmark livestock/dairy opening with a milking-parlor or serviced robotic milker; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`livestockToolEntries` (`tools/livestock/livestock.ts`), `animalCareToolEntries` (`tools/registry/animal-care.ts`), `herdHealthToolEntries` (`tools/registry/herd-health.ts`), `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts`); `TOOL_REGISTRY`/`availableToolsForState:714`/`exportToolSchemas:802` (`tools/registry.ts`); `fallbackArgKeysFor:881` (`input-schema-fallbacks.ts`); `validateToolArgs` (`runner/tool-validation.ts:39`); `invokeTool:835` (`runner/dispatcher.ts`); `dailyMilkKg:62`, `lactationCurveFraction:51`, `shouldDryOff:539`, `dryOffEconomics:828`, `rebreedingStatus:789`, `deriveMilkComponents:577`, `milkComponentPricing:727`, `milkSccDiscountFactor:568`, `milkSettlementValueCents:674`, `dairyTankTick:343`, `nextTankTempC:115`, `tankDumpShare:317`, `tankDumpNotice:375`, `milkAndBlock:461`, `purchaseLactationDay:214` (`engine/dairy-operations.ts`); `HEALTH_TASKS`/`scheduleHealthProgramme`/`runHealthDiagnostic`/`dueHealthTasks` (`engine/herd-health-programme.ts`); `checkLivestockSaleAllowed` (`engine/livestock-health.ts`); `livestockSaleGate` (`engine/livestock-sale-gate.ts`); `workerSkillFactor` call at `registry-livestock.ts:1347`.

## Repo-wide caller searches performed

`skillFactor` → `registry-livestock.ts:1347` and `labor.ts:1213` (resolves prior MC-02). `tankTempC` at sale → `registry-livestock-sales.ts:773` clamp (grounds MC-01). SCC thresholds → three modules with no shared constant (grounds MC-03).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.
