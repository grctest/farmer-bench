# Stage 2 — Dynamics and live callers

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `soil.ts#advanceWeedSeedbank:1135-1157` |
| Reachable | PASS | called on every field each Night tick |
| Executed | PASS | `agronomy.ts:956` with `days: 1 / AGRONOMY_TICKS_PER_DAY` |
| Effective | PASS | growth `(escaped ? 0.06 : 0.01)×days`, control −0.18, cover −0.05×days, clamp 0..1 |
| Observable/recoverable | PASS | invalid/negative days rejected with `RangeError` |
| Settled/durable | PASS | changes persisted soil state |
| Repeatable | PASS | deterministic |

**Trace:** `runTick` → `agronomy.ts` Night pass → `advanceWeedSeedbank` → `field.weedSeedbank` → `yield`/`fieldPestQuality`. The prior 'is it wired?' question is resolved — live writer confirmed. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `beneficials.ts`, `community.ts`, `observe.ts`, `pests.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
