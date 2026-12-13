# Stage 5 - Pathogen risk

Do disposal method and hygiene feed disease introduction, and does deadstock sale rejection recover after disposal?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/state | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Method economics | `manage_predation action=dispose` (unreachable, F1) | `DISPOSAL_METHODS[method].diseaseFactor` (render 0.75, compost 0.85, bury 1) and `predationFactor` (0.85/0.9/1) | `herd.predation.disposalMethod` | status shows `disposalMethod` | `src/farmbench/engine/predation.ts#DISPOSAL_METHODS` | source-verified |
| Introduction multiplier | Night disease pass | `predationIntroductionMultiplier(herd)`: (1 + max(0, 90-bedding)/300 + pests*0.01 + uncollected*0.02) * carcassFactor, rounded to 3 dp | reads `herd.predation`, `uncollectedCarcassCount` | - | `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` | source-verified |
| Consumer | `advanceHerdForTick` -> `advanceHerdDisease` | `introductionMultiplier = min(2, predationIntroductionMultiplier * neighbourIntroductionMultiplier)` | `herd.disease` | `get_herd_status` disease fields | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (line ~1120), `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Deadstock sale gate | any sale | `DEADSTOCK_NOT_SALEABLE` when dead individuals exist | `herd.individuals` | code + enablingTool | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Gate recovery (husbandry) | `husbandry_task task=dispose` | filters `status==='dead' || healthStatus==='dead'` individuals | `herd.individuals` | sale gate clears | `src/farmbench/tools/registry/animal-care.ts` lines 755-769 | source-verified |
| Gate recovery (predation) | `manage_predation action=dispose` | records duty + method only; no individual cleanup | `herd.individuals` unchanged | gate stays blocked | `src/farmbench/engine/predation.ts#chooseDisposalMethod` | source-verified |

## Assessment

The pathogen chain is live: method disease factor and hygiene enter the Night disease introduction multiplier and are clamped into `advanceHerdDisease`. Compounding can also seed an `enteric` infection directly (`DISPOSAL_COMPOUND_PATHOGEN`, stage 4).

The recovery asymmetry is **F7**: only the husbandry dispose path retires dead individual rows, so only that path clears `DEADSTOCK_NOT_SALEABLE`. On the predation path the paid disposal leaves the herd permanently sale-blocked (until an individual-level status change elsewhere). Because the predation path is also unreachable via the schema (F1), the practical effect today is that the one working path is also the only one that recovers.
