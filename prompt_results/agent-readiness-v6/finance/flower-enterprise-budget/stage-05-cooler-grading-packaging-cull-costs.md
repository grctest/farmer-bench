# Stage 5 — Cooler, grading, packaging and cull costs — flower budget

Verdict: **Partial**. Cooler capacity, build cost and cull grade are live; grading/packaging cost lines are not attributed per cut, and the budget helper counts only labour plus cooler. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Cooler asset and capacity gate live | source-verified | `infrastructure-assets.ts#flowerCoolerCapacityGate:379`, build posting `:440` | present |
| Cooler cost read from ledger memos | source-verified | `flower-enterprise.ts#coolerCostCents:50-70` | present |
| Cull grade and decay live | source-verified | `flower-quality.ts`, `flower-contract.ts:37` | present |
| No grading/packaging cost line | source-verified | `flower-enterprise.ts#costCents:119` | gap |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `hold_flowers`, storage/build tools |
| Exact schema | no caller cost argument |
| Registration / availability | storage/infrastructure domain |
| Handler | capacity gate on bunches; cooler build posts cash once |
| Engine mutation | held lots, cooler asset, ledger |
| Scheduler/Night caller | `advanceInfrastructureNight` / quality decay |
| Persisted state / invariants | lot grade/storageQuality, infrastructure assets |
| Observation / alert | cooler notices |
| Ledger / NAV settlement | build cost posted once; cull downgrades reduce realizable grade |
| Exact source symbols | `flowerCoolerCapacityGate`, `advanceFlowerQuality`, `coolerCostCents` |
| Evidence class | source-verified |

## Findings raised here
Residual of FBE-02/FBE-04; no new ranked finding.
