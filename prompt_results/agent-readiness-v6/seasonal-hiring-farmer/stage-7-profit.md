# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Hiring surge, payroll fines, comp claims reach cash | hire/payroll tools | live | ledger post once | Night | worker + penalty seams | notices | dual-basis NAV | ledger.ts, scoring.ts#scoreFarmRun | source-verified |
| Thin vs timely crew changes capacity and task quality | `assign_task`, `capacityResourcesForState` | live | scheduler slots | scheduler | crew state | n/a | task quality effect | scheduler/capacity.ts | source-verified |
| Year-boundary payroll state persists | full season | stamps validated | n/a | Night | invariants | n/a | n/a | assertStateInvariants, invariants-foundation.ts | source-verified |
| Persona profitability under fixed seed | full season | no persona-pure A/B exists | n/a | n/a | n/a | n/a | reference seeds 1–3 unprofitable | scripted-year-baseline.json | committed-artifact |

## Complete source trace

Hiring costs, payroll penalties, comp claims and emergency losses all post through the ledger and reach NAV; crew depth changes real scheduler capacity and task quality. Payroll and worker state survive phase and year boundaries under the invariants hub. No fixed-seed persona-pure comparison isolates hiring timing, and the committed reference reports seeds 1–3 unprofitable. Technical support is partial (two High gaps); economic viability is **not verifiable**.

## Stage findings

- No new finding: persona profitability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

Source rows are **source-verified**; the reference figure is a **committed-artifact**. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
