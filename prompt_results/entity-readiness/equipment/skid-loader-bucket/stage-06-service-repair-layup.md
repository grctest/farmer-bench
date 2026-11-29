# Stage 6 — Service, repair and lay-up

**Entity:** `skid_loader_bucket` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| 100 h / 500 km service clock | `machinery.ts` service helpers | source-verified | Effective | PASS |
| `repairQuoteCents` / parts delays | `machinery.ts:855,880` | source-verified | Effective | PASS |
| `coldStartFailureRisk` / lay-up | `machinery.ts`, `machinery-system.ts#applyMachineLayUp` | source-verified | Effective | PASS |
| Own condition and hours used | per-machine state fields | source-verified | Effective | PASS |

**Full trace:** status → repair quote → repair tool → ledger → restored machine state. **Gates:** all PASS. **Findings:** none. Repair-basis doc resolved (SLB-DOC).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
