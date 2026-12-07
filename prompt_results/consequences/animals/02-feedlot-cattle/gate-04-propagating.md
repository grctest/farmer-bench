# Gate 4 — Propagating

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Herd disease draw | density/housing/vaccination/introduction formula | `advanceHerdDisease` (`livestock-disease.ts:188`) | committed-artifact (`lat.md/livestock-systems.md:25`) |
| Density pressure | bounded contact cap 2 | `WITHIN_HERD_CONTACT_CAP` (per `lat.md/livestock-systems.md:43`) | committed-artifact |
| Per-head SEIR | pen prevalence authority | `advanceAnimalsSeir` (`livestock-cohorts.ts:537`), `penSeirPrevalencePct` (`livestock-tick.ts:775`) | source-verified |
| Neighbour/pen | bounded multiplier | `neighbourIntroductionMultiplier` (`livestock-disease.ts:413`), used `livestock-tick.ts:1119` | source-verified |
| Shared lot | contaminated ration → material vector | `resolveMaterialVectorExposure` (`livestock-tick.ts:1922`) | source-verified |
| Quarantine | blocks movement | `herdQuarantined` (`livestock-disease.ts:183`) | source-verified |
| Processor stall | capacity gate on the pen's load | `processorCapacityGate` (`livestock-processing.ts:110`) | source-verified |

## Verdict

Functional within the pen and across shared ration lots; the SEIR table is the single
prevalence authority when a detail seam exists (`livestock-tick.ts:1147-1171`). Crew/scale
contamination is not modelled as a contact network.
