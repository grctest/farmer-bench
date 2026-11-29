# Stage 9 — Failure modes and recovery

**Entity:** `skid_loader_bucket` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Failure | Guard / code | Class | Non-destructive? | Result |
|---|---|---|---|---|
| Missing attachment | `IMPLEMENT_INCOMPATIBLE` | source-verified | yes | PASS |
| Mismatched job | `checkMachineConfigure` gate | source-verified | yes | PASS |
| Grounded site | `machineGrounded` / `GROUNDED_CONDITION` | source-verified | yes | PASS |
| Empty tank | `machineFuelBurnL` reserve gate | source-verified | yes | PASS |
| Breakdown / cold start | `breakdownHazard`, `coldStartFailureRisk` | source-verified | yes | PASS |
| Lien-blocked sale | `lender.ts` lien gate | source-verified | yes | PASS |

**Recovery:** attach correct implement, correct operation, wait for thaw, refuel, repair, release lien — all reachable. **Gates:** invariants hold; rejected actions leave state unchanged. **Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
