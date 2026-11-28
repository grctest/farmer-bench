# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Rework, withheld wages, urgency premiums reach cash | delegation/payroll tools | live | ledger posts once | Night | worker/task seams | notices | dual-basis NAV | ledger.ts, scoring.ts#scoreFarmRun | source-verified |
| Scheduler capacity changes with delegated hands | `delegate_work_order`, `runScheduler` | live | reassignment + capacity | scheduler | work-order state | notices | costs | scheduler/index.ts | source-verified |
| Year-boundary task/hierarchy retention | full season | invariants validate | n/a | Night | task/org seams | n/a | n/a | invariants-extra.ts#assertDelegationState | source-verified |
| Persona profitability under fixed seed | full season | no persona-pure A/B exists | n/a | n/a | n/a | n/a | reference seeds 1–3 unprofitable | scripted-year-baseline.json | committed-artifact |

## Complete source trace

Rework, withheld wages, urgency premiums and withheld pay post through the ledger into NAV; delegated hands change real scheduler capacity with reassignment notices. Task and hierarchy seams survive phase and year boundaries under delegation invariants. No fixed-seed calibrated-versus-blind-trust A/B isolates delegation calibration, and the committed reference reports seeds 1–3 unprofitable. Technical support is partial; economic viability is **not verifiable**.

## Stage findings

- No new finding: persona profitability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

Source rows are **source-verified**; the reference figure is a **committed-artifact**. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
