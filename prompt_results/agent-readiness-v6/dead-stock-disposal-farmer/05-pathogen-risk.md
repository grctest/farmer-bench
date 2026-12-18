# Stage 5 — Pathogen risk: method, hygiene, disease introduction and deadstock sale recovery

**Stage verdict: Partial.** Method choice and uncollected carcasses genuinely feed disease introduction, deadstock is refused with a registered code at the shared sale gate, and the paid husbandry path retires dead rows. Recovery hints, however, point at non-disposal tools, and the predation disposal path leaves the sale gate blocked.

## Evidence matrix

| Claim | Label | Source |
|---|---|---|
| `DISPOSAL_METHODS` disease factors: render 0.75, compost 0.85, bury 1.0; predation factors 0.85/0.9/1 | source-verified | `src/farmbench/engine/predation.ts#DISPOSAL_METHODS:138-167` |
| `predationIntroductionMultiplier` combines bedding condition, pests, uncollected carcasses and the chosen method's disease factor | source-verified | `predation.ts#predationIntroductionMultiplier:1054-1073` |
| `livestock-tick.ts` passes that multiplier into `advanceHerdDisease` | source-verified | `src/farmbench/engine/livestock-tick.ts:1155` |
| `advanceHerdDisease` uses `annualRisk × ... × max(1, introductionMultiplier)` and stamps severity 0.3 / 14 days / quarantine on a hit | source-verified | `src/farmbench/engine/livestock-disease.ts:294,406`; `lat.md/livestock-systems.md#Disease and health:25` |
| Compounding can seed `enteric` disease on the `disposal.avian` stream | source-verified | `livestock-husbandry.ts:1716-1742` |
| `livestockSaleGate` returns `DEADSTOCK_NOT_SALEABLE` when a herd has dead individuals; code is registered | source-verified | `src/farmbench/engine/livestock-sale-gate.ts:668-685`; `src/farmbench/tools/tool-codes.ts:197,745` (code registration) |
| The refusal's `enablingTool` is `manage_livestock action:depopulate`, which destroys live head rather than disposing | source-verified | `livestock-sale-gate.ts#livestockSaleEnablingTool:134` |
| Predation deaths are recorded as `kind:'death'` movements so disposal clocks see them | source-verified | `predation.ts#advancePredationNight:957-959` |
| Only `husbandry_task` dispose filters dead individual rows; `manage_predation` dispose does not | source-verified | `animal-care.ts:775-789` vs `predation.ts:746-779` |

## Complete trace

- **Public tools.** `manage_predation action=status|hygiene|dispose` (`predation.ts` order 95.4), `husbandry_task task=dispose` (`animal-care.ts` order 90), every livestock sale outlet (`sell_product`, `cull_livestock`, `manage_livestock action:sell`, `send_to_processing`, auction/processor paths) funnels through `livestockSaleGate`.
- **Registration/availability.** As Stage 3. `cull_livestock` and `sell_product` are registered in `animal-care.ts#animalCareEntries` and `registry-livestock-sales.ts` respectively; `sell_product` is additionally exposed for processed/value-added inventory (`registry.ts:1058-1077`).
- **Handler/engine mutation.** Disposal removes dead rows and stamps the duty; sale handlers call `liveHeadSaleGateBlock` → `livestockSaleGate` before removing cash/head (`registry-livestock.ts:2833-2835,2904-2972`); refused lots pay zero.
- **Scheduler/Night caller.** `advancePredationNight` (from `runNightDomainPasses`, `labor-system.ts`) records kills as death movements; `advanceHerdDisease` (livestock Night tick) consumes the multiplier; `advanceDisposalCompounding` may seed `enteric`.
- **Persisted state/invariants.** `herd.individuals[].status/healthStatus`, `herd.predation.disposalMethod`, `herd.care.recentTasks`, `herd.disease`, movement ledger, `disposalCompoundedMovementIds`; `assertPredationState` (`invariants-livestock.ts:396-432`).
- **Observation/alert.** `get_observation.sales.disposal.disposed`, `get_herd_status.disposalCompoundingPreview`, `DEAD_STOCK_OVERDUE` notice naming `manage_predation` (`predation.ts:1044-1045`), sale-gate refusal naming `manage_livestock action:depopulate`.
- **Ledger/NAV.** Disposal charges post expense/cash; refused sale posts no cash (`livestockSaleGate` blocks before settlement); disease effects feed later production/health settlement.
- **Exact symbols.** `predation.ts:138-167,957-959,1044-1045,1054-1073`; `livestock-tick.ts:1155`; `livestock-disease.ts:294,406`; `livestock-sale-gate.ts:124-137,668-685`; `animal-care.ts:775-789`.

## Residual findings

DS-02 (wrong remedy hints across sale gate, observation and predation notice), DS-11 (predation path leaves sale gate blocked). See `findings-and-fixes.md`.
