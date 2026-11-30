# Stage 8 — Profit, invariants and repeatability

**Verdict: not verifiable — technical support partly proven** (source-verified mechanics).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | N/A | full-season surface present |
| Reachable | N/A | no dispatcher authorization |
| Executed | N/A | not re-probed |
| Effective | PARTIAL | source proves seedbank dynamics, tool costs and state persistence |
| Observable/recoverable | PARTIAL | alerts and status present; projection remains advisory |
| Settled/durable | PARTIAL | `assertStateInvariants` validates weed state at boundaries |
| Repeatable | NOT VERIFIABLE | no second fixed-seed season |

Source arithmetic reconciles the ladder costs and dynamics but cannot prove a 365-day path reaches terminal state or that weed management pays. Whole-farm baseline is a `committed-artifact`. **Evidence class:** `source-verified` mechanics; verdict-level limitation applies.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `beneficials.ts`, `community.ts`, `observe.ts`, `pests.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
