# Stage 2 - Mate selection (genetics, mating plan)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=genetics|mating_plan` via `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`. |
| Reachable | pass | Requires a herd; no hidden candidate list. |
| Executed | pass | `src/farmbench/engine/livestock-genetics.ts#selectMatings` ranks candidates from the persisted ledger through `ledgerBreedingCandidates`; caller-supplied candidates are returned as *hypothetical* only. |
| Effective | pass | `#selectionIndex` weights EPDs; `#inbreedingCoefficient`/`#pedigreeInbreedingPct` compute the coefficient and the ceiling rejects an over-limit pair. |
| Observable / recoverable | pass | Recommendations are read-only; a rejected pair reports the ceiling. |
| Settled / durable | pass | Recommendations mutate no breeding state; the chosen mating is only recorded when `breed` runs. |
| Repeatable / economical | pass (technical) | Repeated plans are deterministic. |

## Trace

- Tool: `manage_livestock {action:'genetics'|'mating_plan'}`.
- Registration: `manageLivestockDepth`.
- Handler: read-only.
- Engine: `selectMatings`, `selectionIndex`, `inbreedingCoefficient`, `pedigreeInbreedingPct`, `ledgerBreedingCandidates`.
- Night caller: none.
- Persisted state: genetics ledger.
- Observation/alert: recommendations in the response.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

Caller candidate overrides cannot shift a recommendation away from ledger truth (source comment in `ledgerBreedingCandidates`). No defect found.
