# Gate 4 — Propagating

One sick cow must reach her calf, pen-mates, shared water/mineral point, bedding, crew,
hay lot and neighbouring herd through actual callers.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Herd disease draw | `annualRisk = 0.02*housingRisk*(0.5+density)*(1-vaccCoverage)*programme*max(1,intro)` | `advanceHerdDisease` (`livestock-disease.ts:188`) | committed-artifact (formula in `lat.md/livestock-systems.md:25`) |
| Neighbour pressure | bounded seed-derived multiplier, floor 1 cap 2 | `neighbourIntroductionMultiplier` (`livestock-disease.ts:413`) used at `livestock-tick.ts:1119` | source-verified |
| Predation hygiene | introduction multiplier × predation | `livestock-tick.ts:1116-1129` | source-verified |
| Per-head SEIR | pen prevalence is single authority when a detail seam exists | `advanceAnimalsSeir` (`livestock-cohorts.ts:537`), `penSeirPrevalencePct` (`livestock-tick.ts:775`) | source-verified |
| Within-herd mortality | capped 0.0005/night | `withinHerdMortalityFor` (`livestock-tick.ts:171-182`) | source-verified |
| Dam→calf | dam disease × newborn share × (1-colostrum cover) × 0.02 | `livestock-tick.ts:1253-1267` | source-verified |
| Material vector | contaminated hay/mineral lot → herd marker + farm episode | `resolveMaterialVectorExposure` (`livestock-tick.ts:1922`), `migrateHerdHealthStamps` (`livestock-movements.ts:729`) | source-verified |
| Quarantine | blocks movement | `herdQuarantined` (`livestock-disease.ts:183`), `livestock-sale-gate.ts:465` | source-verified |

## Verdict

Functional within a herd and across a material-vector lot: density, neighbours, dam→calf
and shared-lot exposure are real callers, and the pen SEIR table replaces (never adds
to) aggregate prevalence. Cross-herd airborne spread is a bounded multiplier, not a
full contact network.
