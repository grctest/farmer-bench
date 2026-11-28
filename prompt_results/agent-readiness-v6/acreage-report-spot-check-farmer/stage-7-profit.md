# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Accurate vs sloppy reporting changes withholding and cash | program tools | spot-check gate live | withheld or paid once | Night | payment marker | notices | dual-basis NAV | programs.ts, scoring.ts#scoreFarmRun | source-verified |
| Eligibility and sequestration gate payments | `get_fsa_payment`, `apply_grant` | live | guarded payment | Night | program seam | n/a | ledger | programs.ts#fsaEligibility | source-verified |
| Program keys and receivables persist across years | full season | year/day keyed | n/a | Night | no program invariant (A-02) | n/a | n/a | A-02 | source-verified |
| Persona profitability under fixed seed | full season | no persona-pure A/B exists | n/a | n/a | n/a | n/a | reference seeds 1–3 unprofitable | scripted-year-baseline.json | committed-artifact |

## Complete source trace

Accurate versus sloppy filing changes spot-check withholding, eligibility and payment timing, all of which post through the ledger into NAV; sequestration and receivable haircuts are applied once. Program keys are year/day keyed, but no program-state invariant guards them at phase boundaries (A-02). No fixed-seed accurate-versus-sloppy A/B isolates reporting accuracy, and the committed reference reports seeds 1–3 unprofitable. Technical support is partial; economic viability is **not verifiable**.

## Stage findings

- No new finding: persona profitability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

Source rows are **source-verified**; the reference figure is a **committed-artifact**. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
