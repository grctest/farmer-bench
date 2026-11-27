# Stage 11 — Failure modes and recovery

Verdict: **Not functional**. None of the line guards (insufficient cash/capacity, wrong crop, forged grade/price, warm or skipped cool, bouquet without inputs, stale shelf life, cull sale) can be forced.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower tool to reject |
| Reachable | Fail | No flower batch state |
| Executed | Fail | No handler |
| Effective | Fail | No guard consequence |
| Observable and recoverable | Fail | No enabling tool |
| Settled and durable | Fail | No invariant exercised |
| Repeatable and economical | Fail | No retry |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Tool codes are central | `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | No flower-line codes | source-verified |
| Dispatcher is transactional | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | Generic rollback/idempotency | source-verified |
| Value-added invariants are live | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863` | Known lines/batches only | source-verified |
| Design intent requires guards | `lat.md/tool-domains.md:29` | Taxonomy documented; no flower case | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower tool.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower handler.
4. **Engine mutation.** No half-applied batch possible.
5. **Scheduler / Night caller.** No flower Night pass.
6. **Persisted state + invariants.** No flower seam to corrupt.
7. **Observation / alert.** No recovery code.
8. **Ledger / NAV settlement.** No money moves.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FGRD-01 through FGRD-11 apply. Each fix needs a specific non-destructive code with an `enablingTool` and a regression pair. See `findings-and-fixes.md`.
