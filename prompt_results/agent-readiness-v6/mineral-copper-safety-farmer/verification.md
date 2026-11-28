# Verification — mineral-and-copper-safety farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` symbol on 2026-11-28; all stage claims use this class.
- **committed-artifact**: `README.md:3`; published baseline lens set (no mineral lens); dated evidence.
- **historical**: prior caller-forged-flag and uncalled-hazard concerns used as leads and explicitly refuted; MN-01 partially resolved.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail and changes copper attribution); opening: default benchmark livestock opening; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`mineralBalancingDose`, `applyMineralTick`, `supplementMinerals`, `setMineralDeficiencies`, `mineralStatus`, `mineralBalanceReport`, `assessCopperPoisoning:503`, `assessCopperRisk:615`, `applyCopperPoisoning:681`, `COPPER_TOXICITY_WITHDRAWAL_DAYS:75`, `COPPER_DOSING_PER_HEAD_CAP:86`, `purchaseLactationDay` (`engine/livestock-nutrition.ts`); `bodyConditionScore`, `bcsTrend`, `feedHazardTrigger:91` (caller :129) (`livestock-depth.ts`); `feedHazardHealthFactor` (`livestock-health.ts`); `conditionDrift`, `dailyMortality` (`livestock-reserves.ts`); `assessFeedHazard` (`livestock-ration.ts`); `advanceHerdForTick` (`livestock-tick.ts`); `manageLivestockFollowups` (`tools/livestock/registry-livestock-followups.ts`, aliases :1377-1383, copper :672-679, read :1159); `manageLivestock` (`registry-livestock.ts`); `w3ReadToolEntries` (`tools/registry/w3-read-tools.ts`); `animalCareToolEntries`; `livestockSaleGate` (`engine/livestock-sale-gate.ts`); `buildObservation`/`observe-views.ts`/`observe-alerts.ts`; `postLedgerEntry`, `scoreFarmRun`, `livestockNavValueCents`, `assertStateInvariants`.

## Repo-wide caller searches performed

`feedHazardTrigger` → `livestock-depth.ts:129` (refutes prior uncalled-helper claim). `capped` → `livestock-nutrition.ts:723,786` (partially resolves MN-01). `assessCopperRisk` vs `assessCopperPoisoning` → separate calls at `followups.ts:1159` and `:672` (grounds MN-02). `setMineralDeficiencies` → validates flags (refutes forged-flag claim).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.
