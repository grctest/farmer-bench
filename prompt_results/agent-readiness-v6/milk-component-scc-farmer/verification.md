# Verification — milk-component and SCC farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` on 2026-11-29 (HEAD `b170effb`); all stage claims use this class.
- **committed-artifact**: lens `18-milk-components-scc-farmer` (seed 3, metric cash, delta 55910) in `docs/reference/scripted-year-baseline.json#lensCounterfactuals`; dated evidence.
- **historical**: prior MC-02 used as a lead and explicitly resolved.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); opening: default benchmark dairy opening with a milking parlor or serviced robotic milker; horizon 365 days. No probe executed.

## Dispatcher / shared-infrastructure chain (source-verified)

`TOOL_REGISTRY:579` → `providerVisibleTools:741` / `exportToolSchemas:807` → `availableToolsForState:715` → `validateToolArgs` `runner/tool-validation.ts:43` / `normalizeToolArgKeys` `tools/registry-types.ts:357` → `invokeTool` `runner/dispatcher.ts:901` → handler → engine → `buildObservation:2702` → `postLedgerEntry:141` → `scoreFarmRun:968` → `assertStateInvariants:115`.

## Symbols directly confirmed present

`livestockToolEntries:81`, `animalCareToolEntries:1897`, `herdHealthToolEntries:20`, `sellLivestockProduct:357`, `manageLivestock:161`, `manageLivestockHusbandry:74`; `dailyMilkKg:62`, `lactationCurveFraction:51`, `shouldDryOff:539`, `dryOffEconomics:828`, `rebreedingStatus:789`, `deriveMilkComponents:577`, `milkComponentPricing:727`, `milkSccDiscountFactor:568`, `milkSettlementValueCents:674`, `dairyTankTick:343`, `nextTankTempC:115`, `tankDumpShare:317`, `tankDumpNotice:375`, `milkAndBlock:461`, `purchaseLactationDay:214` (`engine/dairy-operations.ts`); `HEALTH_TASKS`/`scheduleHealthProgramme`/`runHealthDiagnostic`/`dueHealthTasks` (`engine/herd-health-programme.ts`); `checkLivestockSaleAllowed:92` (`livestock-health.ts`); `livestockSaleGate` (`livestock-sale-gate.ts`); `workerSkillFactor` call `registry-livestock.ts:1405`; sale clamp `registry-livestock-sales.ts:774`.

## Repo-wide caller searches performed

`skillFactor` → `registry-livestock.ts:1405` (resolves MC-02). `tankTempC` at sale → `registry-livestock-sales.ts:774` clamp (grounds MC-01). SCC thresholds → three modules with no shared constant (grounds MC-03).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: tools/livestock/registry-livestock-sales.ts:774 `Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)`; engine/dairy-operations.ts#TANK_TEMP_SAFE_MAX_C/#tankDumpShare. New/relevant symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
