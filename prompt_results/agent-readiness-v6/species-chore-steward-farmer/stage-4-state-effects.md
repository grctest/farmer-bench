# Stage 4 — State effects

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do litter condition, brooder temperature, egg units, care-ledger stamps and health deltas persist and reach production, welfare, saleable inventory or care reads?

## Trace

| Element | Value |
|---|---|
| Producers | `performSpeciesChore` writes `litterConditionPct`, `brooderTempC`, `productUnits`, `yardSiting`, care tasks via `src/farmbench/engine/care.ts#recordCareTask` |
| Consumers | `src/farmbench/engine/care.ts#careStatus`/`#herdIsNeglected` read the care ledger into `get_herd_status`; welfare bedding component reads litter/bedding; `layerProductionFactor` reads brooder/litter penalties; egg lots are inventory |
| Night | `advanceSpeciesChoresNight` decays litter, docks health below 40%, penalizes brooder outside 24-35 °C, ages floor eggs, and applies cold-chain/staleness rules to egg lots |
| Persisted state | all of the above on the herd and inventory |
| Ledger/NAV | egg lots carry value; health affects mortality
| Invariant | `assertCropAnimalCareState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Note
A stamp without a consumer would fail here; each chore stamp above has a named reader. The exception is `mortality_pickup`, whose stamp has no disposal consumer (stage 3).
