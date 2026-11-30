# Stage 7 — Failure modes and recovery

**Verdict: fully functional** (source-verified, shared chain).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | spray/weed tools publish rejection codes |
| Reachable | PASS | out-of-stage, over-large weed, non-row-crop hoe, insufficient cash, blocked label, duplicate spray paths present |
| Executed | PASS | `application-constraints.ts` label/stage gate (`LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `plantBackMet`) |
| Effective | PASS | rejections happen before ledger writes |
| Observable/recoverable | PASS | specific codes, state unchanged on rejection |
| Settled/durable | PASS | no posting on rejection |
| Repeatable | PASS | deterministic |

**Evidence class:** `source-verified`. No runtime probe.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `beneficials.ts`, `community.ts`, `observe.ts`, `pests.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
