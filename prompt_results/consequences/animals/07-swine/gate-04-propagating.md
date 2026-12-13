# Gate 4 — Propagating

**Verdict: pass within herd and to neighbours/manure; partial for pen-to-pen workers (source-verified).**

| From | To | Mechanism | Source |
|---|---|---|---|
| Infected herd | neighbouring herd | `neighbourIntroductionMultiplier` raises the disease introduction hazard, capped; same premises weighs 1, other premises 0.5 | `livestock-disease.ts#neighbourIntroductionMultiplier` (:413), `#NEIGHBOUR_PRESSURE_CAP` |
| Infected pen | clean pen in the same herd | per-head SEIR (`advanceAnimalsSeir`) with pen-local pressure only; aggregate prevalence when no detail seam | `livestock-detail-tick.ts#penSeirPrevalencePct`; `livestock-cohorts.ts#advanceAnimalsSeir` |
| Herd disease | shared workers / water | shared-worker spread and water availability are herd-level inputs; no separate worker-pathogen vector was found beyond the herd hazard | `livestock-tick.ts`; `livestock-tick-helpers.ts#waterAvailabilityForHerd` |
| Manure | field / water / neighbour | `manureKg` → storage → zone spread (`applyPenManureZoneSpread`), setbacks, winter ban, MMP compliance | `manure-storage.ts`; `crop-zone-commit.ts`:1301; `grazing.ts#penManureZoneSpread` |
| Dead stock | predators / disease | uncollected carcasses raise attractance and introduction; disposal method scales both | `predation.ts#uncollectedCarcassCount`, `#DISPOSAL_METHODS` |
| Poor hygiene | disease | bedding/pest pressure feeds `predationIntroductionMultiplier` | `predation.ts#predationIntroductionMultiplier` |
| Stale bedding | ammonia | `ammoniaPpmForHerd` → health penalty + mortality add-on | `livestock-husbandry.ts#ammoniaPpmForHerd` |
| Piglet chilling | litter loss | `assessCreepZone`/`assessColdWetNewborn` head loss reduces the next-cycle herd | `livestock-husbandry.ts#herdDiscipline` |

Limits: sow and piglets share one `HerdState`; there is no separate nursery herd unless the agent buys one. No runtime probe was run, so rates are source-derived.
