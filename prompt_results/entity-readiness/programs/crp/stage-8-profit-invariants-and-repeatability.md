# Stage 8: Profit, invariants and repeatability

Verdict: **Not verifiable** · Evidence class: **source-verified arithmetic; no runtime probe**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Readout plus Night settlement | `observe.ts:1369`; `transfers-night.ts:349` |
| Reachable | Year-scoped marker allows a second season | `programs.ts:253-258` |
| Executed | Second year pays again under a fresh marker | `transfers-night.ts:358` |
| Effective | Rental per acre × acres, capped | `calibrated-finance.ts:416-422` |
| Observable | Ledger memo and breach notice | `transfers-night.ts:429` |
| Settled | Balanced entry; cash re-derived | `transfers-night.ts:426-455` |
| Repeatable | Not proven in this audit (no run) | — |

## Trace and notes

- Source arithmetic: 35 acres × 26,750c/acre = 936,250c/year, below the 5,000,000c annual cap. A 10–15 year contract is *not* modelled; the payment simply repeats while `crp:<parcelId>` remains enrolled (F-02).
- Since no fixed-seed 365-day run was executed, technical repeatability and economics are both unproven. The economic figure is a projection, not a run result.
- Invariants: enrollment and payment touch only bounded application markers, `funds` markers and a balanced ledger entry; `assertStateInvariants` re-validates on the next tick.

Findings: F-02 (shared with stage 1).
