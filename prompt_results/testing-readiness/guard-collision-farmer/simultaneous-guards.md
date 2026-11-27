# Simultaneous guards

**Verdict: SHORT-CIRCUIT BY DESIGN.** All four guards exist on both paths, but a call reports the first failing guard rather than all four.

## Design intent

The prompt expects "all four guards must fire on the same call, not one short-circuiting silently." [[lat.md/runner-internals.md#Guards, limits, and validation]] documents a fixed guard order on each path and states that precedence differences are observable behavior.

## Source trace (source-verified)

- `src/farmbench/runner/invoke-guards.ts:10-18` is the authoritative precedence table:
  - direct (`invokeDirectTool`): `UNKNOWN_TOOL → BANKRUPT → reflection-phase gate → PHASE_NOT_ALLOWED → ROUND_BUDGET_EXHAUSTED`.
  - dispatcher (`invokeToolCore`): `ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`.
  - shared predicate: terminated runs block every call except `reflect` and `get_*` reads (`:27-28`).
- `src/farmbench/runner/dispatcher.ts:915` `invokeToolCore`; branch codes appear at `:930` (round budget), `:959` (payload), `:978` (limit), `:992` (unknown tool), `:1003/:1074/:1167/:1279` (phase), `:1128` (tool not available), `:1147` (bankrupt).
- `src/farmbench/runner/limits.ts:10,13,16` caps: `MAX_ARGS_BYTES = 64 KiB`, `MAX_TOOL_CALLS_PER_ROUND = 12`, `MAX_CALL_ID_CHARS = 256`.
- `src/farmbench/runner/tool-validation.ts:39` `validateToolArgs` runs after the boundary guards.

## Observed state changes / rejection codes (source-derived)

- A call with all four conditions true returns the first guard's code; the remaining conditions are not evaluated or reported. This is not silent in the sense of an unguarded path — each guard is independently testable on its own — but the prompt's "all four fire" criterion is not met.
- No state mutation can occur before the first rejection because the guards precede the handler (`dispatcher.ts:915+`).

## Assessment

Report as a specification divergence: the engine chooses deterministic first-failure semantics, not aggregation. The parity defect is the material finding; see [path-parity.md](path-parity.md).
