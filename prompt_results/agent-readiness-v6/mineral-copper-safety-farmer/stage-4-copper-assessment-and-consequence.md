# Stage 4 — Copper assessment and consequence

## Stage verdict

Partially functional. `assess_copper_risk` is an honest dry-run and committing sheep × cattle-mineral dosing books toxicity, health/head loss, veterinary cost, 28-day withdrawal and a 100-head attribution cap; the read and commit paths call the same pure assessment (source-verified; runtime not re-probed).

## Scope

Use read-only `assess_copper_risk`, then commit via `manage_livestock action=minerals`: sheep × cattle-mineral toxicity, health/head loss, veterinary cost, individual stamps or group treatment and the 100-head cap.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `assess_copper_risk` (`src/farmbench/tools/registry/w3-read-tools.ts:496-549`, phase `*`, read-only); `manage_livestock action=minerals` (stage 2). | source-verified |
| Provider schema / fallback / aliases | W3 tool admits `herdId`, `productId`, `quantityKg`; `manage_livestock` accepts `inventoryLotId`/`quantityKg`. | source-verified |
| Dispatcher validation | `validateToolArgs` requires positive quantity and known product/herd on the read tool. | source-verified |
| Handler | `assessCopperRiskTool` uses `assessCopperPoisoning` directly (:528-543) with `mutatesState:false`; `mineralsFollowup` calls the same assessment after inventory debit (:554-567). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` (:463-534: 160 mg/kg, 50 mg/head saturation, 20% mortality, 5,000 + 750/head vet, 112-tick withdrawal); `#applyCopperPoisoning` (:641+) stamps up to `COPPER_DOSING_PER_HEAD_CAP=100` individuals or writes a group treatment. | source-verified |
| Scheduler / Night caller | `applyCopperPoisoning` is synchronous; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` advances SEIR clocks for stamped individuals. | source-verified |
| Persisted state / invariants | Individual `diseaseId:'copper_toxicity'` stamps or group `TreatmentRecord`; `assertLivestock` and `assertStateInvariants`. | source-verified |
| Observation | Read tool returns `band`, `severity`, `doseMgPerHead`, `recommendedProductId`; commit result returns `deathsHead`, `dosedHead`, `capped`, `withdrawalDays`. | source-verified |
| Ledger / NAV / scoring | Veterinary cost posted once via `postLedgerEntry` (`veterinary` debit, `cash` credit); head loss reduces `livestockNavValueCents`. | source-verified |

## Positive path

An agent assesses a sheep herd before dosing, sees `severe`, selects `sheep-mineral`, and commits a clean dose; an accidental cattle-mineral dose books the predicted toxicity and vet bill.

## Negative / guard path

Non-sheep or copper-free SKU returns a clean assessment; unknown herd/product → rejection; the commit never silently refuses a sheep/cattle-mineral mismatch.

## Citations

`src/farmbench/tools/registry/w3-read-tools.ts:496-549`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:550-631`; `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `#assessCopperPoisoning`, `#applyCopperPoisoning`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS`, `#COPPER_DOSING_PER_HEAD_CAP`.

## Stage findings

- No wiring defect confirmed; severity, mortality, cost and cap are all state-derived and the read/commit paths share one pure assessment.
