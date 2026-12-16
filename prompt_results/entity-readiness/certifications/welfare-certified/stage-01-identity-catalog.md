# Stage 1 - Identity and catalog

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `certifications.json` `welfare_certified` row (8%, 1,500c/ac, 1 record, 20%, transition 0, product ids) | committed-artifact | pass |
| Reachable | Exposed by `get_certifications`/`get_programs` | source-verified | pass |
| Executed | `certificationStatus` clock-derived | source-verified | pass |
| Effective | In-year reachable (transition 0) | committed-artifact | pass |
| Observable | Status readout | source-verified | pass |
| Settled | n/a | - | - |

**Verdict.** Pass.
