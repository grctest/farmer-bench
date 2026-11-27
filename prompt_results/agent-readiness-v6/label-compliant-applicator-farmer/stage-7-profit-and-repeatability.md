# Stage 7: profit and repeatability

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Gated vs ungated cash difference | spray_field | Both paths post inventory and spray costs | `postWorkOrderCosts` via scheduler | `runScheduler` | ledger postings balanced | n/a | `postLedgerEntry` (29 external callers) | scheduler/index.ts:1691, ledger.ts:141 | source-verified |
| Yield/standing effect of discipline | no dedicated tool | `sprayCoverageEfficacy`, resistance and complaint helpers | Called by agronomy/completion/Night | Night tick | quality/complaint state | alerts | NAV via `scoreFarmRun` | agronomy.ts, scoring.ts:968 | source-verified |
| 365-day terminal settlement | end_day / run | Standard systems built by `createStandardSystems` | `assertStateInvariants` at tick/commit | fixed system order | snapshots, dual-basis NAV | n/a | `scoreFarmRun` (8 callers) | tick.ts, scoring.ts | source-verified |
| Persona profitability | n/a | No label-clean vs ungated persona A/B tool | n/a | n/a | n/a | n/a | committed reference seeds 1–3 unprofitable | README.md:3, docs/reference/scripted-year-baseline.json | committed-artifact |

## Complete source trace

A second legal spray cycle and a second mode rotation are mechanically reachable: inventory is consumed and replenished through `inputs`, the work-order lifecycle is repeatable, and `resistanceFactorAfterSpray` is mode-aware through `agronomy.ts#fieldMoaResistance` (`lat.md/precision-agronomy.md`). The horizon is long enough for an REI/plant-back cycle. However, profitability cannot be established from source: there is no label-discipline A/B, and the committed reference is unprofitable on all three published seeds. Runtime success of a full-season path was not probed.

## Stage findings

- No finding ID: economic viability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
