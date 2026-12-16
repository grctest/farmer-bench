# Stage 8 - Profit, invariants and repeatability

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | ledger/scoring/invariants surface | source-verified | pass |
| Reachable | Certification state validates through `assertStateInvariants` | source-verified | pass |
| Executed | Application, records and premium post once | source-verified (shape) | partial |
| Effective | Fees vs premium in one 365-day run | not measured - the 18% organic premium cannot be earned in one run | unproven |
| Observable | Dual-basis NAV | source-verified | pass |
| Settled | NAV reconciliation | source-verified | pass |
| Repeatable | Second season with durable status | not re-probed | unproven |

**Verdict.** **Not verifiable** for economics from source: within 365 days `organic` is a fee/compliance cost without the 18% premium, which is carryover-only.
