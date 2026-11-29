# Stage 7 — Observation and alerts

**Entity:** `skid_loader_bucket` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| `get_machinery_status` discloses condition/hours/attachment | `registry/machinery.ts:691-759` | source-verified | Observable | PASS |
| Service due and next enabling tool | `registry/machinery.ts`, `observe.ts#buildObservation` | source-verified | Observable | PASS |
| Configure status | `machinery-configure.ts` status path | source-verified | Observable | PASS |
| Effective fuel rate published | `pumpRateLPerHour: null` (`:748`) | source-verified | Observable | PARTIAL (SLB-04) |

**Full trace:** state → status payload → observation/alerts. **Gates:** Observable PARTIAL. **Findings:** SLB-04 (Low, carried).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
