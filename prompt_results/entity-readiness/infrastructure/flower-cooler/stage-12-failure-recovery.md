# Stage 12 — Failure modes and recovery

Verdict: **Not functional**. None of the cooler-specific guards (insufficient cash, duplicate build, over-capacity, failed/warm cooler, out-of-window repair, cull sale, stale structure) can be forced because the entity does not exist.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower codes registered |
| Reachable | Fail | No cooler state to fail |
| Executed | Fail | No handler to reject or roll back |
| Effective | Fail | No guard consequence |
| Observable and recoverable | Fail | No enabling tool |
| Settled and durable | Fail | No invariant exercised |
| Repeatable and economical | Fail | No retry to perform |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Tool codes are central | `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | No flower-cooler literals | source-verified |
| Dispatcher is transactional | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | Generic rollback/idempotency | source-verified |
| Invariants are live | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | Holds trivially for absent cooler | source-verified |
| Design intent requires specific codes | `lat.md/tool-domains.md:29` | Taxonomy documented; no flower case | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No cooler tool to reject.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower handler.
4. **Engine mutation.** No half-applied cooling possible.
5. **Scheduler / Night caller.** No cooler Night pass.
6. **Persisted state + invariants.** No cooler seam to corrupt.
7. **Observation / alert.** No recovery code.
8. **Ledger / NAV settlement.** No money moves.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FCOOL-01 through FCOOL-11 apply. Each fix needs a specific non-destructive code with an `enablingTool` and a regression pair. See `findings-and-fixes.md`.
