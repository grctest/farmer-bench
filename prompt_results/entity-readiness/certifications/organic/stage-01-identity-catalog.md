# Stage 1 - Identity and catalog

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `certifications.json` `organic` row (3 transition years, 18%, 3,000c/ac, 1 record, 25% audit; 15 crop ids) | committed-artifact | pass |
| Reachable | `get_certifications`/`get_programs` expose catalog ids through the certification tool group | source-verified | pass |
| Executed | `src/farmbench/engine/certifications.ts#certificationStatus` is clock-derived | source-verified | pass |
| Effective | `certificationUnreachableThisRun` distinguishes multi-year from in-year ids | source-verified | pass |
| Observable | Status readout names the transition and remaining days (`certificationDaysRemaining`) | source-verified | pass |
| Settled | n/a at identity | - | - |

**Verdict.** Pass: the 365-day unreachability is honest disclosed design, not a defect.
