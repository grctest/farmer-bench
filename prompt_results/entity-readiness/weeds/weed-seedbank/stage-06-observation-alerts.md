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

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `beneficials.ts`, `community.ts`, `observe.ts`, `pests.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
