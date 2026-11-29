# Stage 7 — Profit (dead-stock farmer)

**Stage verdict: Not verifiable.** A source-only audit can show the disposal mechanics are live and bounded, but cannot claim persona profitability.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Prompt/late/compost/renderer/bury cost ladder | `DISPOSAL_METHODS:130`, `chooseDisposalMethod:519` | source-verified | pass (mechanics live) |
| Disease/standing/cash effects of method | `predationIntroductionMultiplier:718`, `advanceDisposalCompounding:1490`, `postLedgerEntry:141` | source-verified | pass |
| NAV includes herd/inventory/receivables | `scoreFarmRun:968` (`engine/scoring.ts`) | source-verified | pass |
| Persona-specific disposal counterfactual | lens `47-deadstock-versus-cull-farmer` (seed 3, metric nav, delta 605000) `docs/reference/scripted-year-baseline.json#lensCounterfactuals` | committed-artifact | DS-05 (Low) |

## Complete trace

- **Public tools:** all disposal and sale tools above.
- **Registration / availability:** n/a for profit accounting.
- **Handler → engine:** settled through `postLedgerEntry:141` and `scoreFarmRun:968`.
- **Scheduler / Night caller:** Night compounding caller confirmed; no persona probe executed.
- **Persisted state / invariants:** cash/ledger agreement, bounded records, `assertStateInvariants:115`.
- **Observation / alert:** deadline/disposal readouts.
- **Ledger / NAV:** charges post once; NAV counts surviving assets/liabilities.
- **Repeatability:** not runtime-probed.

**DS-05 (Low):** publish a fixed-seed disposal-lens counterfactual with a reviewed floor rather than relying on dated lens 47. Positive: prompt disposal shows a positive NAV delta over neglect. Negative: neglected disposal shows compounding fines/disease and fails closed. Economic viability remains **Not verifiable** by this audit.
