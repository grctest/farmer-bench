# Path parity

**Verdict: DIVERGENT (top finding).** The direct engine path and the dispatcher report different winning codes for the same four-way collision.

## Design intent

The prompt expects "a stable, identical winning code across paths"; [[lat.md/design-decisions.md#Evidence over claims]] says publication requires collected artifacts rather than prose assertions, so the divergence must be reported rather than explained away.

## Source trace (source-verified)

- `src/farmbench/runner/invoke-guards.ts:10-17` explicitly records the two orders (quoted in [simultaneous-guards.md](simultaneous-guards.md)) and says "a full `advanceOnce` unification must reconcile precedence deliberately because which code wins when several guards trip is observable behavior."
- Dispatcher first branch: `src/farmbench/runner/dispatcher.ts:930` returns `ROUND_BUDGET_EXHAUSTED` once `roundsUsed` reaches the phase limit; this precedes unknown-tool (`:992`) and bankrupt (`:1147`).
- Direct path first branch: `invoke-guards.ts:11-12` tests `UNKNOWN_TOOL` before `BANKRUPT` and `PHASE_NOT_ALLOWED`, with `ROUND_BUDGET_EXHAUSTED` last.
- [[lat.md/runner-internals.md#Guards, limits, and validation]] confirms: "Guard *order* is deliberately different on the two paths... a full `advanceOnce` unification is deferred."
- `src/farmbench/tools/tool-codes.ts#canonicalToolCode` is opt-in and never rewrites codes on the wire (`:897-902`), so the two different codes both reach the agent unchanged.

## Observed state changes / rejection codes (source-derived)

- Collision state (budget spent, unknown tool name, bankrupt, night phase):
  - dispatcher winner: `ROUND_BUDGET_EXHAUSTED`.
  - direct winner: `UNKNOWN_TOOL`.
- Both are registered codes (`tool-codes.ts`), so neither becomes `HARNESS_ERROR`; the divergence is a parity break, not a classification failure.
- No state mutation on either path. `needs runtime confirmation` for a live dual-path probe; the source precedence is unambiguous.

## Assessment

High severity: a client that branches on the rejection code can behave differently depending on how it reaches the same engine mutation. Fix by unifying precedence in a shared `invokeOnce` guard function used by both paths, with a regression asserting identical winning codes for the four-way collision.
