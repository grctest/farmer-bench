# Stage 6 — Observation and alerts

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `scout_field`, `get_field_status.weedRisk`, `observe-alerts` |
| Reachable | PASS | read/scout tools available in field-work phases |
| Executed | PASS | `weedRiskView:371-435` builds status from persisted state |
| Effective | PASS | alerts carry thresholds and enabling tools (`scout_field`, `get_crop_guide`) |
| Observable/recoverable | PASS | persisted seedbank/carryover/resistance visible |
| Settled/durable | PASS | no settlement from readers |
| Repeatable | PASS | pure |

**Trace:** `buildObservation` → `weedRiskView` → alerts → enabling tool. **Evidence class:** `source-verified`.
