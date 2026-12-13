# Stage 14 - Profit, invariants and repeatability

Verdict: **Not verifiable** for economics and repeatability (source-only audit; no run executed). Invariants are structurally present.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Balanced ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | Pass |
| Invariants post-invoke | `src/farmbench/runner/dispatcher.ts` -> `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Unique ids | `assertStateInvariants` (machines, work orders, bound machines) | source-verified | Pass |
| NAV includes the cutter once | `src/farmbench/engine/scoring.ts#collectRawSums` | source-verified | Pass |
| Cut memory and grade persist | `flowerCutting`, lot `storageQuality.flowerQuality` are persisted state | source-only | Not verified |
| Second season persists condition/hours/service | persisted fields | source-only | Not verified |
| 365-day terminal state without harness faults | no run | - | Not verified |
| Economics | no run; see below | - | Not established |

## Economics

Source facts that bound a season: 850,000c new (450,000c used, 19,000c/month lease),
7-day lead, 2.5 ac/h catalog capacity, per-cut labour at 12 h/acre for a 4-person
flower crew (48,000c/acre provisional), and flower bunch revenue settled by the
flower channels. No seed run was executed, so no profitability claim is made; the
scripted reference year is not evidence for this machine.

## Repeatability

Repeat cuts within one stand are modelled (`cutsThisYear` vs
`expectedCutsPerYear`). A second season reuses the same asset (one unit per
equipment id). Neither was executed or verified at runtime.
