# Stage 1 - Identity and catalog

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `certifications.json` `organic_transitional` row (0 years, 9%, 1,500c/ac, 2 records, 35%) | committed-artifact | pass |
| Reachable | `get_certifications`/`get_programs` expose it | source-verified | pass |
| Executed | `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` is the in-code reachable profile | source-verified | pass |
| Effective | `certificationUnreachableThisRun` excludes only multi-year ids; this one is reachable | source-verified | pass |
| Observable | Status readout | source-verified | pass |
| Settled | n/a | - | - |

**Verdict.** Pass: the only organic id reachable in one run.
