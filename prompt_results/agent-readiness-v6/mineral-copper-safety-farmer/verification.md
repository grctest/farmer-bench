# Verification — mineral-and-copper-safety farmer

## Evidence classes

- **source-verified**: all stage claims, read from current files/symbols.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; dated evidence only.
- **historical**: prior audit findings used as leads only.
- **runtime-probed**: none. No `--seed 1` dispatcher probe, `bun test`, check chain, CLI, season run or provider. Runtime behavior **not re-probed**.

## Run parameters for any future authorized probe

Seed `--seed 1`; `standard` herd detail and `realism_v1` cohort/individual detail tested separately (copper attribution differs); default opening with a mineral lot and at least one sheep/dairy herd; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`mineralBalancingDose`/`applyMineralTick`/`supplementMinerals`/`setMineralDeficiencies`/`mineralStatus`/`mineralBalanceReport`/`deriveMineralDeficiencies`/`assessCopperPoisoning`/`assessCopperRisk`/`applyCopperPoisoning`/`copperWithdrawalUntilDay` (`engine/livestock-nutrition.ts:260,109,184,216,161,292,503,615,681`), `COPPER_TOXICITY_WITHDRAWAL_DAYS`/`COPPER_DOSING_PER_HEAD_CAP`/`MAX_COPPER_DOSE_STAMPS`/vet constants (`livestock-nutrition.ts:75-88`), `bodyConditionScore`/`bcsTrend`/`feedHazardTrigger` (`engine/livestock-depth.ts`), `feedHazardHealthFactor` (`engine/livestock-health.ts:149`), `conditionDrift`/`dailyMortality` (`engine/livestock-reserves.ts`), `assessFeedHazard` (`engine/livestock-ration.ts:313`), `advanceHerdForTick` (`engine/livestock-tick.ts:294,1097`), `manageLivestockFollowups` (`tools/livestock/registry-livestock-followups.ts:610-830,1381`), `manageLivestock` (`tools/livestock/registry-livestock.ts`), `w3ReadToolEntries` (`tools/registry/w3-read-tools.ts:492,543`), `animalCareToolEntries`/`track_condition` (`tools/registry/animal-care.ts:799`), `livestockSaleGate` (`engine/livestock-sale-gate.ts`).

## Searches performed

`assessFeedHazard|feedHazardTrigger|feedHazardHealthFactor` → live callers in `livestock-tick.ts:1097` and `registry-livestock.ts:524` (refutes dead-helper concern). `deficiencyFlags|clearDeficiencies` in followups → caller flags reported as ignored; state-derived flags used (refutes forged-label concern). `assess_copper_risk|assess_mineral_status|track_condition` → read tools installed. `recordTreatment` id includes `startedTick` (no cross-day id collision).

## Limits

Intermittent filesystem I/O errors occurred during parallel-audit activity; every recorded claim rests on a read or grep that succeeded. No claims are made about unread regions. No runtime success is claimed.
