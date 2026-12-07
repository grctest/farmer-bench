# Stage 7 — NAV, decommission and resale

## Stage question

Do the wind structure, decommission liability and capacity factor reach `computeNav`/`computeDetailedNav` once, and does conversion remove crop NAV without double counting?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | NAV breakdown read tools. |
| Reachable | Pass | source-verified | Standard scoring path. |
| Executed | Pass | source-verified | `computeNav` reads structures and payables. |
| Effective | Partial | source-verified | Structure basis applied; reported `navDeltaCents` does not match. |
| Observable | Pass | source-verified | `structures` and obligations in the breakdown. |
| Settled & durable | Pass | source-verified | Recomputed from persisted state. |
| Repeatable | Pass | source-verified | Pure. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Structure resale in NAV | `src/farmbench/engine/scoring.ts#collectRawSums` 584-590; `assembleNav` 682, 704 | source-verified | Uses `resaleValueCents`. |
| Decommission payable in obligations | `#outstandingObligationsCents` 1274-1304; total 700-722 | source-verified | Reduces NAV. |
| Capacity factor in NAV | not found | source-verified | SO-02 still open (Low). |
| Detailed NAV reconciles | `#computeDetailedNav` 1647-1662 | source-verified | Confirmed. |
| `navDeltaCents` helper | `energyNavDeltaCentsPerAcre` 384-400 | source-verified | Includes annual revenue; ≠ NAV (EN-WIN-06). |
| Disposal proceeds helper | `diversifiedDisposalProceedsCents` 419-431 | source-verified | Used by digester retire, not energy retire. |

## Trace

Conversion → structure (resale 60%) + payable (10%) → monthly wear and fire damage → `computeNav` → structures + obligations → total → detailed NAV → observation.

## Source-verified specifics and gaps

- 1 acre wind at full condition: real NAV change = −1,400,000 + 840,000 − 140,000 = −700,000¢; helper reports 840,000 + 160,000 − 1,400,000 − 140,000 = −540,000¢ (EN-WIN-06, 160,000¢ overstatement).
- Energy divestiture recovers no resale proceeds (shared with solar; `retire_enterprise` energy branch).
