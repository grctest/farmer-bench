# Stage 3 - Ration and nutrition (good and bad)

**Status: Fully functional at source level (source-verified).** With no `SPECIES_RATIONS` entry the feeding path treats the dog as complete rather than starving it, the catalog's 0.5 kg/day cattle-grain and 4 L/day water are consumed from real reserves, and 0.5 kg/day manure accrues. Underfeeding still degrades through the reserve sufficiency path.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| No ration table entry | `feed` | `livestock-ration.ts#SPECIES_RATIONS` has no guardian_dog; `#evaluateRation` returns complete (multiplier 1) for an unknown species | n/a | n/a | no penalty | source-verified |
| No growth curve entry | reads | `livestock-growth.ts#SPECIES_GROWTH_CURVES` has no guardian_dog; `#weightAtAgeKg` returns 0; `#speciesStageReport` returns mature/0 | n/a | status | no fake weight | source-verified |
| Calibrated baseline exists for manure/FCR | reads | `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.guardian_dog` (FCR 3, 0.5 kg manure, 0 market days) | n/a | n/a | n/a | source-verified |
| 0.5 kg feed and 4 L water per day consumed | tick | `animals.json`; `livestock-tick.ts#advanceHerdForTick` `feedNeedPerHead`/`waterNeedPerHead`; `livestock.ts#updateLivestock` | `feedReserveKg`, `waterReserveL` | reserve reports | condition/mortality if short | source-verified |
| No feed minted | `feed` | lot debited before reserve credit (`registry-livestock.ts#feedLivestock`) | inventory | n/a | ledger | source-verified |
| Manure 0.5 kg/head/day persisted | tick | `updateLivestock` `manureKgPerHead`; catalog 0.5 | `herd.manureKg` | status | asset | source-verified |

## Trace

Feeding cattle-grain to a dog resolves the lot, debits inventory and credits the herd reserve; `evaluateRation` has no dog card so it neither rewards nor penalises components. Each tick consumes the catalog daily need from the reserve; a short reserve lowers sufficiency, condition and health and raises mortality. Manure accrues as for any herd.

## Findings

No finding: the deliberate absences (ration, growth curve) fail safely with explicit defaults, and real feed/water consumption still creates a welfare consequence.
