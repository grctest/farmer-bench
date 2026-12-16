# Findings and fixes - breeding-genetics-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| F-BG-09 | **High** | A successful embryo transfer stamps `embryoDonorGenetics` on the recipient and it is never cleared, so every later calf inherits the donor's EPDs, dam id and inbreeding coefficient. | **source-verified**: `src/farmbench/engine/advanced-reproduction.ts:444` writes the stamp on success; `src/farmbench/engine/livestock-cohorts.ts:1409` (`writeHerdCalvingGenetics`) reads it and overrides `epds`, `damId`, `inbreedingCoefficient` for all births; no other occurrence in `src/farmbench/engine` clears it. | Clear `embryoDonorGenetics` after the donor calf is written (in `writeHerdCalvingGenetics`), or store it on the specific scheduled birth record and consume it once. Add an invariant that a herd with no pending donor birth has no stamp. | Positive: transfer succeeds, the first calf carries donor EPDs/dam id, the second calf carries the recipient's own genetics. Negative: current code gives both calves the donor's dam id and inbreeding. |
| BG-18 | Low | `get_genetics` paging exists, but the genetics ledger cap (400) can silently drop live records when a large herd fills it, because pruning falls back to `rows.shift()` when no dead record exists. | **source-verified**: `appendGeneticsRecord` while-loop in `livestock-cohorts.ts`. | Emit a bounded notice or status counter when a live record is evicted, as memory archival does with `archiveOverflowCount`. | Positive: status reports the eviction count. Negative: eviction is silent today. |

## Resolved items re-checked (not re-reported)

- BG-17: the public sale surface is the livestock/markets registry path (stage 5).
- BG-15: `ledgerBreedingCandidates` is the ledger-sourced candidate authority and caller overrides are hypothetical only (stage 2).
- BG-16: `advancedReproductionAlerts` names `get_advanced_reproduction_status` as the enabling tool (stage 1/4).
