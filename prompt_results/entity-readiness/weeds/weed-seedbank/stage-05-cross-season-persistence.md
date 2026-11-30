# Stage 5 — Cross-season persistence

**Verdict: fully functional** (source-verified mechanics).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | seedbank on `FieldState`, published in status |
| Reachable | PASS | Night writer runs each tick/year |
| Executed | PASS | `agronomy.ts:956` persists updated seedbank |
| Effective | PASS | `fieldMoaResistance` seeds opening resistance from prior work orders (`agronomy.ts:332`) |
| Observable/recoverable | PASS | status shows persistent state |
| Settled/durable | PASS | invariants at tick/year boundary |
| Repeatable | NOT VERIFIABLE | second season not re-probed |

**Trace:** Night `advanceWeedSeedbank` → persisted field state → year boundary → `fieldMoaResistance` projection at next season. **Evidence class:** `source-verified` mechanics; two-season behavior not runtime-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `beneficials.ts`, `community.ts`, `observe.ts`, `pests.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
