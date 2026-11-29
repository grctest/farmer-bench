# Stage 13 — Failure modes and recovery

**Entity:** `flower_cutter` · **Verdict: Functional (FC-01 carries)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Failure | Guard / code | Class | Non-destructive? | Result |
|---|---|---|---|---|
| 7-day lead not cleared | `LEAD_TIME_EXCEEDS_HORIZON` (`registry/machinery.ts`) | source-verified | yes | PASS |
| Out-of-scope crop | `checkMachineConfigure` / `headerCoversCrop` | source-verified | yes | PASS |
| Combine substitute | `machine-capability.ts:652-695` `IMPLEMENT_INCOMPATIBLE` | source-verified | yes | PASS |
| Mud / frost | `machineGrounded` / wear gates | source-verified | yes | PASS |
| Rain on bloom / full cooler | capacity + weather gates | source-verified | yes | PASS |
| Missing/unqualified crew | `HAND_HARVEST_LABOUR` / `QUEUED` | source-verified | yes | PASS |
| Dry tank / overdue service / cold start | fuel/service/cold gates | source-verified | yes | PASS |
| `cut_flowers` cannot be ordered directly | `WORK_ORDER_OPERATIONS` lacks it (`work-orders.ts:17-46`) | source-verified | yes | FAIL (FC-01) |

**Gates:** no cash mint, duplicate asset, half-applied cut or stranded order on any guarded path; `assertStateInvariants` holds. **Findings:** FC-01 (High).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
