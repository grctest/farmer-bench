# Stage 1 — Identity and state

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `get_field_status.weedRisk` (`observability.ts:567`); `scout_field` |
| Reachable | PASS | field-scoped read with no hidden prerequisite |
| Executed | PASS | engine-derived state, not caller label |
| Effective | PASS | `field.weedSeedbank` clamped 0..1 in `soil.ts#advanceWeedSeedbank:1135` |
| Observable/recoverable | PASS | `weedRiskView:371-435` publishes persisted seedbank/carryover/resistance plus alerts |
| Settled/durable | PASS | persisted on `FieldState`; validated at invariants |
| Repeatable | PASS | pure readers |

**Trace:** `get_field_status` → `weedRiskView` → `field.weedSeedbank`. **Evidence class:** `source-verified`.
