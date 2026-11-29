# Stage 11 — Failure modes and recovery

**Entity:** `greenhouse` seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Failure | Guard / code | Class | Non-destructive? | Result |
|---|---|---|---|---|
| Duplicate enable | `ALREADY_CONTAINED` (`greenhouse-climate.ts:100-102`) | source-verified | yes | PASS |
| Out-of-range setpoint | mode union + numeric validation | source-verified | yes | PASS |
| Climate controller fault | `fault` + `nextTool=service` (`registry/greenhouse.ts:205,214`) | source-verified | yes | PASS |
| Disease outbreak | settlement factor reduces quality | source-verified | yes | PASS |
| Invalid beneficial release | `INCOMPATIBLE_BENEFICIAL` (`:156-161`) | source-verified | yes | PASS |
| Flood-damaged structure | `protectAssetsFromFlood:1320` | source-verified | yes | PASS |
| Double sale | disposal removes asset | source-verified | yes | PASS |

**Recovery paths:** disable/re-enable, correct setpoint, repair, release right beneficial, protect, re-list — all source-verified reachable.

**Gates:** `assertStateInvariants` prevents seam being sold as structure, blocks double sale, keeps crop/energy state consistent across tick.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
