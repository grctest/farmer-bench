# Stage 12 — Profit, invariants and repeatability (dairy cow, rerun3)

Verified current: purchases, TMR, water, milking labour, treatments, genetics, calf/manure and graded milk (components/SCC) post through ledger and NAV; second-lactation persistence is source-supported. Verdict: partially functional because DC-01/DC-02 remain; economic viability not verifiable.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` | source-verified | pass |
| Invariants across tick/year | `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Observation | `observe.ts#buildObservation` | source-verified | pass |
| Repeat lactation / genetics merit | `advanced-reproduction.ts#advanceReproductionNight`, `livestock-genetics.ts#selectionIndex` | source-verified | pass; DC-01 dry-off |
| Guard paths | over-capacity, missing TMR, hot tank, mastitis, withdrawal, HPAI, dead sale all gate | source-verified | pass |
| Fixed-seed profitability | no dispatcher run | not re-probed | economic not verifiable |

## Full trace

- **Settlement:** each milk/sale/manure event posts once; `scoreFarmRun` includes herd/tank/receivables.
- **Durability:** invariants and snapshots survive tick/phase/year boundaries.
- **Technical vs economic:** supported with DC-01/DC-02; no runtime profitability claim.

## Findings / now-fixed

- Carries DC-01…DC-06; no new finding. No resolved finding at this stage.
