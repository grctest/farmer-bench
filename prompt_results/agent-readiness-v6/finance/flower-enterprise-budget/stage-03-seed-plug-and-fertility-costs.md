# Stage 3 — Seed/plug and fertility costs — flower budget

Verdict: **Partial**. Catalog seed/nitrogen cost helpers are live for paper economics, but no flower-specific seed/plug or fertility cost posts to a per-cut budget. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `seedCostCentsPerAcre`, `nitrogenCostCentsPerAcre` live | source-verified | `catalog/economics.ts:89,123` | present |
| Flower budget cost stack excludes them | source-verified | `flower-enterprise.ts#costCents:119` (`labour + cooler`) | FBE-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | generic fertility/input tools (not flower budget lines) |
| Exact schema | caller cannot supply zero-cost input to engine helpers |
| Registration / availability | crop/input domains |
| Handler | source-derived costs |
| Engine mutation | generic ledger postings, not flower-cut attributed |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | ledger |
| Observation / alert | generic input notices |
| Ledger / NAV settlement | posted once per generic action |
| Exact source symbols | `seedCostCentsPerAcre`, `nitrogenCostCentsPerAcre` |
| Evidence class | source-verified |

## Findings raised here
FBE-02 recurs (cost stack incomplete in the only budget helper).
