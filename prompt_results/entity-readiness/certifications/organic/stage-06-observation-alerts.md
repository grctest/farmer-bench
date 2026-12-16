# Stage 6 - Observation and alerts

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Certification application rows publish through `dex`/observation readiness and `get_programs` | source-verified | pass |
| Reachable | Read-only, no hidden state | source-verified | pass |
| Executed | Status, due dates, eligible acres/crops, next enabling tool | source-verified (shape) | pass |
| Effective | `regulatorStandingView` is live in observation views | source-verified | pass |
| Observable | Sales readiness readout includes `recordsComplete` | source-verified | pass |
| Settled | n/a | - | - |

**Verdict.** Partial: the readout is wired; its exact rendered fields were not re-probed.
