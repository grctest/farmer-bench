# Stage 13 — Failure modes and recovery

Verdict: **Not functional**. None of the cutter-specific guards can be forced because the operation, scope and asset do not exist; generic failure handling is live but has no flower call site.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower code/rejection literal |
| Reachable | Fail | No flower state to fail |
| Executed | Fail | No flower handler to reject or roll back |
| Effective | Fail | No guard consequence |
| Observable and recoverable | Fail | No enabling-tool notice for a flower failure |
| Settled and durable | Fail | No invariant exercised for a flower failure |
| Repeatable and economical | Fail | Guard paths cannot be staged or retried |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Tool codes are registered centrally | `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | No flower-specific code | source-verified |
| Work-order activation keeps proposals | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:2066` | `activate_work_order` hint for known operations | source-verified |
| Invariants are live | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | No flower state to validate | source-verified |
| Dispatcher is transactional | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | Idempotency and batch rollback generic | source-verified |
| Design intent requires specific codes | `lat.md/tool-domains.md:29`, `lat.md/scheduler.md:39` | Codes and resume rules documented; no flower case | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower tool to reject.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower handler.
4. **Engine mutation.** No half-applied cut is possible because no cut exists.
5. **Scheduler / Night caller.** No queued flower order to strand.
6. **Persisted state + invariants.** `assertStateInvariants:102` holds trivially for absent flower state.
7. **Observation / alert.** No enabling tool can be named.
8. **Ledger / NAV settlement.** No money can be minted or lost for the cutter because none moves.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCUT-03, FCUT-04, FCUT-05, FCUT-07 and FCUT-09 apply. Each fix should register a specific code (`CROP_SCOPE_MISMATCH`, `IMPLEMENT_INCOMPATIBLE`, `NO_QUALIFIED_CREW`, `COOLER_FULL`, `LATE_ORDER`) with an `enablingTool` and a non-destructive retry. See `findings-and-fixes.md`.
