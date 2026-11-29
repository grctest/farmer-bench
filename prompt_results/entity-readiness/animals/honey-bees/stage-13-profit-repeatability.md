# Stage 13 — Profit, invariants and repeatability (honey bees, rerun3)

Verified current: establishment, syrup, treatments, chore labour, moves, replacement, graded honey and pollination fees post through ledger/NAV; guard paths fail safely. Verdict: partially functional because HB-01/HB-03/HB-04/HB-05 remain; economic viability not verifiable.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` | source-verified | pass |
| Invariants across tick/year | `state/invariants.ts#assertStateInvariants`, `assertApiaryContracts` | source-verified | pass |
| Observation | `observe.ts#buildObservation` | source-verified | pass |
| Repeat season clocks | mite growth 0.001, queen failure 0.175, winter loss 25–35%, 45-day regrowth | source-verified | pass |
| Guard paths | buy via buy_livestock, 31st colony, withdrawal, smoke taint, sprayed bloom, starved strip, dead-colony contract | source-verified | pass with HB friction |
| Fixed-seed profitability | no dispatcher run | not re-probed | economic not verifiable |

## Full trace

- **Settlement:** honey/fees/manure-free apiary post once; `scoreFarmRun` includes apiary value and receivables.
- **Durability:** invariants and snapshots survive tick/phase/year; `allocateColonyId` survives winter loss.
- **Technical vs economic:** seam source-verified; no runtime profitability claim.

## Findings / now-fixed

- Carries HB-01…HB-05. No resolved finding this re-run; recent source changes strengthen the seam but do not close an existing finding.
