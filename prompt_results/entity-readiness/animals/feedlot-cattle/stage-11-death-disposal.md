# Stage 11 — Death, disposal and disease failure

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | Daily mortality baseline 0.0002/day for feedlot | source-verified | `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.beef_feedlot` | Pass |
| Executed | `settleMortality` computes integer head loss / mortality debt; `advanceHerdForTick` applies it on Night | source-verified | `livestock-tick-helpers.ts#settleMortality`; `livestock-tick.ts` (night) | Pass |
| Executed | Mortality removes head and writes down herd value | source-verified | `livestock.ts#updateLivestock`; `livestock-value.ts#removeHeadAndValue`; `livestock-health.ts#herdValueAfterMortality` | Pass |
| Executed | Disease/prevalence can add mortality (`withinHerdMortalityFor`, `diseasePenalties`, `diseaseDensityMortality`) | source-verified | `livestock-tick.ts`; `livestock-disease.ts#advanceHerdDisease` | Pass |
| Executed | Predation/pen accidents kill on `advancePredationNight` (labor system) and record death movements | source-verified | `predation.ts#advancePredationNight`; `labor-system.ts:571` | Pass |
| Executed | Dead individuals are refused at the sale gate (`DEADSTOCK_NOT_SALEABLE`) when selected by id | source-verified | `livestock-cohorts.ts#saleGateForHerd` (dead check) | Pass |
| Executed | Deadstock disposal is a paid, once-keyed path (`husbandry_task action=dispose`) with compounding | source-verified | `tools/registry/animal-care.ts:683`; `livestock-husbandry.ts#disposalCompoundCharge` | Pass |
| Executed | `assertStateInvariants` validates herd reserves/health and individual statuses, but does not cross-check `herd.head` against living `individuals` | source-verified | `state/invariants-livestock.ts#assertLivestock`; `state/invariants-advanced-systems.ts` | **Fail — FL-08** |
| Effective | Disease/cull cannot be rerouted via a live outlet to bypass the carcass gate | source-verified | shared `livestockSaleGate` on `sellLivestock`, `auction`, `processor_delivery`, `send_to_processing` | Pass (same gates; note FL-02 basis) |
| Observable | `HERD_ATTRITION`, `HERD_PREVALENCE`, `PEN_CLEANING` alerts, deadstock disposal notice | source-verified | `observe-alerts.ts`; `livestock-tick.ts` notices | Pass |
| Settled | Disposal charges post once; a paid disposal retires dead individual rows | source-verified | `livestock-husbandry.ts#disposalCompoundCharge`; `animal-care.ts` dispose | Pass |

## Trace

- `advanceHerdForTick` (Night) → `settleMortality({ speciesId, health, reserves,
  thermal, disease, overstock, hazard, ... })` → integer `headLost`.
- `updateLivestock` subtracts head, reduces `valueCents` via mortality write-down
  (`herdValueAfterMortality`), posts the mortality write-off ledger.
- Predation: `advancePredationNight` rolls `predationRisk`, records `kill`
  movements, and the disposal clock sees them.
- Disposal: `husbandry_task action=dispose` (or `manage_predation
  action=dispose_deadstock`) charges per head and stamps care; once-keyed.
- Sale refusal: per-animal selection checks `isDeadAnimal(animal)` first and
  returns `DEADSTOCK_NOT_SALEABLE`.

## Gap

**FL-08 (Low)** — no invariant asserts that `herd.head` equals the number of
`status === 'active'` individual rows, so a state divergence between the
aggregate head count and the per-head table would not be caught by
`assertStateInvariants` (the sale gate protects the sale path but not the
invariant).

## Verdict

**Partially functional** — mortality, disposal, disease failure and the shared
sale gate all work; invariants lack the head↔individual consistency check.
