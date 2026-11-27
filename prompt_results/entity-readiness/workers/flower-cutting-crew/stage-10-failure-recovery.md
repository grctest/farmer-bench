# Stage 10 — Failure modes and recovery

Verdict: **Not functional**. None of the crew guards (no worker, unqualified worker, no-show, over-shift, missing PPE, dangerous heat, dry/overdue cutter, rejected filing, refusal to pay, full cooler) can be forced.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower tool or rejection code |
| Reachable | Fail | No flower state to fail |
| Executed | Fail | No handler to reject |
| Effective | Fail | No guard consequence |
| Observable and recoverable | Fail | No enabling tool |
| Settled and durable | Fail | No invariant exercised |
| Repeatable and economical | Fail | No retry |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Tool codes are central | `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | No flower-crew literals | source-verified |
| Dispatcher is transactional | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | Generic rollback/idempotency | source-verified |
| Invariants are live | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | Holds trivially for absent flower state | source-verified |
| Design intent requires codes | `lat.md/tool-domains.md:29` | Taxonomy documented; no flower case | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower crew tool.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower handler.
4. **Engine mutation.** No half-applied cut possible.
5. **Scheduler / Night caller.** No queued flower order.
6. **Persisted state + invariants.** `assertStateInvariants:102` holds trivially.
7. **Observation / alert.** No enabling tool.
8. **Ledger / NAV settlement.** No money moves.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FCREW-01 through FCREW-10 apply. Each fix needs a specific non-destructive code with an `enablingTool` and a regression pair. See `findings-and-fixes.md`.
