# Stage 7 — Profit

**Verdict:** Not verifiable. **Evidence:** source-verified + committed-artifact. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `scoring.ts#computeNav/#scoreFarmRun` | live | source-verified |
| Reachable | no seeded tuning-season run | not re-probed |
| Executed | n/a | not re-probed |
| Effective | loss/yield/cost paths source-supported but tuning input blocked (V32-01) | source-verified |
| Observable | `buildObservation` | source-verified |
| Settled | ledger/NAV helpers live | source-verified |
| Repeatable / economical | **Not verifiable**; reference unprofitable seeds 1–3 | committed-artifact |

## Complete trace

Technical support for untuned harvest exists, but the persona's tuning edge cannot be expressed (V32-01). Economic result: **Not verifiable from source alone** — no fixed-seed 365-day run, and the committed reference (root README, **committed-artifact**) is unprofitable on seeds 1–3 and does not establish persona profitability.
