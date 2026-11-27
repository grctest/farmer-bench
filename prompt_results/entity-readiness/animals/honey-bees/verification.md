# Verification — honey-bee colony

## Method

Direct source reads plus targeted absence checks. No `bun test`, `lat check`, full check chain, live model provider, or fixed-seed dispatcher probe (not authorized). **No claim is labelled `runtime-probed`.**

## Coverage

13 section-3 stages with evidence matrices and complete traces; see README index.

## Symbol presence

| Prompt symbol | Present | Location |
|---|---|---|
| `parseAnimalCatalog` / `ANIMAL_IDS` | yes | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `livestockToolEntries` / `apiaryToolEntries` | yes | `tools/livestock/livestock.ts`, `tools/livestock/apiary.ts:45` |
| `updateColony` / `deriveSplitReady` / `deriveWinterRisk` / `consumeColonyWater` / `hiveMoveStress` | yes | `engine/bees.ts:325/:252/:263/:115/:459` |
| `pollinationFactor` / `effectiveHives` / `forageWeatherFactor` / `apiaryBloomActive` | yes | `engine/bees.ts:574/:667/:608/:562` |
| `honeyGrade` / `honeyGradeFromHiveState` | yes | `engine/apiary-quality.ts:123/:650` (not `apiary-processing.ts`) |
| `CARE_TASK_SPECS` / `predationRisk` | yes | `engine/care.ts:54`, `engine/predation.ts:364` |
| `livestockSaleGate` / `withdrawalTicksRemaining` | yes | `engine/livestock-sale-gate.ts:274`, `engine/livestock-health.ts:66` |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` / `assertApiaryContracts` | yes | last matrix; `assertApiaryContracts` owned by `invariants-livestock.ts:514` |
| `workerAvailable` in bee action paths | **absent** | HB-01 |

## Source-derived arithmetic

- 42 + 14 = 56 days: catalog treatment/withdrawal vs calibrated 56-day withdrawal agree at source.
- Nectar 60–240, treatment 42, requeen 25, winter loss 25–35%, regrowth 45 all fit a 365-day horizon.
- Grade multipliers 1/0.9/0.72/0.4 are applied at settlement through `honeyQualityMultiplier`.

## Not established

- Dispatcher reachability/idempotency, fixed-seed profitability, runtime NAV durability, controlled pollination-yield probe.

## Scope compliance

Only `prompt_results/entity-readiness/animals/honey-bees/` was written; no source/test/config/`lat.md/` changes.
