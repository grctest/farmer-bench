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

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `beneficials.ts`, `community.ts`, `observe.ts`, `pests.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
