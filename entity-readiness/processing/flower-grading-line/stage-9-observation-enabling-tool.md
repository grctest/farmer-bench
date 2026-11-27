# Stage 9 — Observation and enabling tool

Verdict: **Not functional**. The registry and observation builder are live, but no line capacity, batch, grade counts, shelf life, holding conditions or next enabling tool can be disclosed, and no florist sale requires a graded/packed batch.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower line status entry |
| Reachable | Fail | No enabling predicate |
| Executed | Fail | No sale gate |
| Effective | Fail | Raw bunches cannot be refused at sale |
| Observable and recoverable | Fail | No line view |
| Settled and durable | Fail | No gated settlement |
| Repeatable and economical | Fail | No gate to retry |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Availability predicate is live | `src/farmbench/tools/registry.ts#availableToolsForState:714` | No flower line predicate | source-verified |
| Observation is live | `src/farmbench/engine/observe.ts#buildObservation:2280` | No flower line/batch view | source-verified |
| Enabling-tool checks are live | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | No flower tool code | source-verified |
| Design intent requires discovery | `lat.md/tool-catalog.md:49`, `lat.md/tools.md:24` | Value-added tools documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower line tool chain.
2. **Registration / availability.** `availableToolsForState:714` has no flower predicate.
3. **Handler.** No sale handler checks a graded batch.
4. **Engine mutation.** No line state.
5. **Scheduler / Night caller.** No flower Night pass.
6. **Persisted state + invariants.** No batch seam.
7. **Observation / alert.** `buildObservation:2280` has no flower block.
8. **Ledger / NAV settlement.** No gated cash.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FGRD-05 and FGRD-11 (High/Medium). Fix: add a line/batch view in `buildObservation:2280` and a graded/packed-batch predicate in `availableToolsForState:714`; make florist outlets refuse raw bunches with a named enabling tool. See `findings-and-fixes.md`.
