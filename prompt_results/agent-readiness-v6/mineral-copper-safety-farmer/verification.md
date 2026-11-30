# Verification — mineral-and-copper-safety farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` on 2026-11-29 (HEAD `b170effb`); all stage claims use this class.
- **committed-artifact**: published 120-lens counterfactual set (no mineral lens); dated evidence.
- **historical**: prior caller-forged-flag and uncalled-hazard concerns used as leads and explicitly refuted; MN-01 partially resolved.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail and changes copper attribution); opening: default livestock opening; horizon 365 days. No probe executed.

## Dispatcher / shared-infrastructure chain (source-verified)

`TOOL_REGISTRY:579` → `providerVisibleTools:741` / `exportToolSchemas:807` → `availableToolsForState:715` → `validateToolArgs` `runner/tool-validation.ts:43` / `normalizeToolArgKeys` `tools/registry-types.ts:357` → `invokeTool` `runner/dispatcher.ts:901` → handler → engine → `buildObservation:2702` → `postLedgerEntry:141` → `scoreFarmRun:968` → `assertStateInvariants:115`.

## Symbols directly confirmed present

`mineralBalancingDose:260`, `applyMineralTick:109`, `supplementMinerals:184`, `setMineralDeficiencies:216`, `mineralStatus:161`, `mineralBalanceReport:292`, `assessCopperPoisoning:503`, `assessCopperRisk:615`, `applyCopperPoisoning:681`, `COPPER_TOXICITY_WITHDRAWAL_DAYS:75`, `COPPER_DOSING_PER_HEAD_CAP:86`, `purchaseLactationDay:214` (`livestock-nutrition.ts`); `bodyConditionScore:18`, `bcsTrend:44`, `feedHazardTrigger:91` (caller `:129`) (`livestock-depth.ts`); `feedHazardHealthFactor:149` (`livestock-health.ts`); `conditionDrift:136`, `dailyMortality:194` (`livestock-reserves.ts`); `assessFeedHazard:313` (`livestock-ration.ts`); `advanceHerdForTick` (`livestock-tick.ts`); `manageLivestockFollowups:76`, `manageLivestock:161`, `w3ReadToolEntries:654`, `animalCareToolEntries:1897`; `livestockSaleGate` (`livestock-sale-gate.ts`); `buildObservation:2702`, `observe-views.ts`, `observe-alerts.ts`; `postLedgerEntry:141`, `scoreFarmRun:968`, `livestockNavValueCents`, `assertStateInvariants:115`.

## Repo-wide caller searches performed

`feedHazardTrigger` → `livestock-depth.ts:129` (refutes prior uncalled-helper claim). `capped` → `livestock-nutrition.ts:723,786` and emitted at `followups.ts:750` (partially resolves MN-01). `assessCopperRisk` vs `assessCopperPoisoning` → separate calls at `followups.ts:1159` and `:672` (grounds MN-02). `setMineralDeficiencies` → validates flags (refutes forged-flag claim).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/livestock-nutrition.ts#applyCopperPoisoning now returns `attributionCapped` (663/726/790) but engine/livestock-sale-gate.ts has no consumer. New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
