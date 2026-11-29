# Stage 7 — Profit

**Verdict:** Not verifiable. **Evidence:** source-verified + committed-artifact. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `scoring.ts#computeNav/#scoreFarmRun` | live | source-verified |
| Reachable | no seeded marketing-season run | not re-probed |
| Executed | n/a | not re-probed |
| Effective | price-lock/shortfall/default/roll postings source-supported | source-verified |
| Observable | `buildObservation` | source-verified |
| Settled | ledger/receivables/margin/NAV helpers live; V35-01 fixed | source-verified |
| Repeatable / economical | **Not verifiable**; reference unprofitable seeds 1–3 | committed-artifact |

## Complete trace

With the Critical double-post fixed, technical support for the marketing loop is source-supported. Economic result: **Not verifiable from source alone** — no fixed-seed 365-day run, and the committed reference (root README, **committed-artifact**) is unprofitable on seeds 1–3 and does not establish persona profitability.
