# Stage 5 — Recovery and NAV

**Verdict: partially functional — two residual gaps** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | notices, `get_water_status`, `get_field_status`, work-order status |
| Reachable | PASS | failure paths reachable via expiry, burst, drought |
| Executed | PARTIAL | burst failure writes a durable notice; expired-right completion silently no-ops (SF-01) |
| Effective | PARTIAL | field water and energy cash diverge on the silent path |
| Observable/recoverable | FAIL (SF-01/SF-03) | no enabling tool on right expiry; status view premise stale |
| Settled/durable | PASS | notices persist; pivot and water-right capital counted once (`scoring.ts#waterRightCapitalCents`) |
| Repeatable | NOT VERIFIABLE | no fixed-seed second season |

**Trace:** work order → completion → unresolved-right branch (SF-01) → no notice; contrast burst branch with notice + `repair_burst_pipe`. **Evidence class:** `source-verified`; economics `committed-artifact` only.
