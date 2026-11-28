# Stage 2 — Elections — tax-aware farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_tax_forms` what-if | assetCostCents, expensingLimitCents, rateBps | financeFilingsToolEntries:82 | validation only; no state write | none | ignoredArgs | source-verified |
| `file_tax_return` | expensingLimitCents, assetCostCents, deductions aliases | financeTaxToolEntries:136 | `validateTaxElection` rejects above-cap/phantom values then echoes keys as ignored; `stateDerivedTaxPosition` supplies actual election | stamps filing and posts net/refund | specific violations `EXPENSING_ABOVE_CAP`, `BASIS_NOT_RECORDED`, `UNSUPPORTED_DEDUCTIONS` | source-verified |

## Complete trace

`validateTaxElection` computes `taxElectionState(state, input.assetClass ?? 'machinery')`, pushes every caller election key into `ignoredArgs` and only produces violations for above-cap requests. This is an honest trust boundary against minting deductions, but the persona's advertised election choice has no public mutation (TAX-01).

## Findings raised in this stage

- **TAX-01 (High) — no election mutation.**
