# Stage 4 — Control decision and economics

**Verdict: partially functional — ladder engine-constant (WD-04)** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `weedToolDecision` (`application-constraints.ts:733`), `scout_field` ladder |
| Reachable | PASS | stage-appropriate legal tool selected from state |
| Executed | PASS | `agronomy.ts#weedCompletionCharges:434` via `weedPassChargeCents` |
| Effective | PASS | weeder 800¢/0.4 h, hoe 1,400¢/0.6 h, herbicide 2,800¢/0.1 h charged once per pass |
| Observable/recoverable | PASS | scout publishes the same published ladder |
| Settled/durable | PARTIAL | single posting, but no catalog row/provenance backs the price |
| Repeatable | PASS | deterministic |

**Trace:** `scout_field` advice → spray/weeding work order → `weedPassChargeCents` → ledger. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `beneficials.ts`, `community.ts`, `observe.ts`, `pests.ts`. Open finding(s) carried here: `WD-04`. No runtime provider or full suite was run.
