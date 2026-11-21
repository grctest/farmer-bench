# Invariant 3 — Call-pattern invariance

**Verdict: GUARDED for final state identity.** Different `callId` values and batch groupings reached the same final `stateHash` and score. Intermediate phase position can differ when a batch exceeds the per-phase round budget, but the probes converged after `end_day`.

## Intent (docs)

- `lat.md/tools.md#Dispatcher sessions` — `invokeTool` enforces budgets/validation/idempotency; idempotency key combines optional `callId` with a content hash of tool name, arguments, phase and round; `invokeBatch` runs transactionally with rollback.
- `lat.md/runner-internals.md#Guards limits and validation` — `MAX_CALL_ID_CHARS`, `MAX_TOOL_CALLS_PER_ROUND` caps.
- `lat.md/runner-internals.md#Session snapshots and perturbation` — batch rollback snapshots every mutable seam.
- `lat.md/simulation.md#Determinism` — seed-addressed draws imply call order should not change physics.

## Reality (source)

- `src/farmbench/runner/dispatcher.ts#idempotencyKey` (`:693-711`) — `canonicalHash({name, args: stripUndefinedValues(args), phase, day, yearIndex})` (`:699-707`); key is `callId + ":" + digest`, or `native:<roundsUsed>:<digest>` when no `callId` (`:708-710`). Because `roundsUsed` only appears in the no-callId key, explicit callIds decouple dedup from round position.
- `src/farmbench/runner/dispatcher.ts#invokeTool` (`:716-738`) charges one round per call; `#invokeBatch` (`:1296-1388`) charges **one round per batch** (`:1359-1365`) and calls `invokeToolInternal(..., countRound=false)` per call. Both call `closePhaseAtRoundLimit` (`:727`, `:1364-1366`). `stripUndefinedValues` at `:659-674` sanitizes args before hashing.
- Rollback/atomicity: `snapshotSessionMutable` / `restoreSessionMutable` (`:1325`, `:1345`), batch guard rejects oversize and misplaced `end_phase`/`end_day` (`:1300-1323`).
- `lat.md/providers.md#Session loop` notes reads consume per-phase rounds, so batching matters to the agent prompt even when final state converges.

## Runtime evidence (seed 1)

`probe-call-pattern.ts` — same three tool actions (`set_tillage_system field F-001 no_till`, `get_observation`, three `end_day` calls), varying only call identity/grouping:

| Variant | Final `stateHash` | Clock | `scoreFarmRun.profitCents` | harness errors |
|---|---|---|---|---|
| individual `invokeTool`, explicit callIds `cid-A`/`cid-B`/`day-0..2` | `bca68f3e3bc6ce26eb772b08adc2b80d4274bd39285f181793837580b14d9713` | `0:4:morning:12` | `-38193` | 0 |
| `invokeBatch` with different callIds `cid-X`/`cid-Y` | `bca68f3e…` | `0:4:morning:12` | `-38193` | 0 |
| individual `invokeTool`, **no** callIds (native keys) | `bca68f3e…` | `0:4:morning:12` | `-38193` | 0 |

Over-budget stress (8 `get_observation` reads + `set_tillage_system` + read + `end_day`):

| Variant | Mid-run clock (before `end_day`) | Mid-run `stateHash` | Final `stateHash` after `end_day` |
|---|---|---|---|
| 8 individual calls | `0:1:evening:2` | `9e46b2ef78cea4…` | `7e64e12ff6f84aed03174ee09ac60e1782854d45ad4493d177f0d002e3c0e8ac` |
| one 8-call batch | `0:1:morning:0` | `630bfe0e9db2913…` | `7e64e12ff6f84aed…` |

The mid-run phase/state divergence is real (individual calls trip the morning round limit and auto-close the phase; a single batch charges one round), but the final identity after a common `end_day` converged. **Needs runtime confirmation** for sequences where a phase-gated mutation is issued after the round limit: such a call could be accepted in one pattern and rejected in the other, and that was not exhaustively swept here.

No callId-driven final-state divergence was observed.

## Cross-relevance to agent-readiness-v2

- `agent-readiness-v2/forage-hay-enterprise-farmer/findings-and-fixes.md:87-88` and `agent-readiness-v2/large-crew-multi-foreman-farmer/stage-5-task-lifecycle.md:20` — both record `idempotencyKey → canonicalHash` throwing on `undefined` args; current code strips them (see `canonical-hashing.md`), so those defects are fixed since v2.
- `agent-readiness-v2/crops-only-farmer/stage-7-profit.md:22` reports 1,700 successful tool calls and 0 rejected for a 365-day driver — consistent with stable batch/idempotency behavior in long runs.

## Proposed fixes (prose only)

1. Document that `invokeBatch` charges one round per batch (not per call) and that an over-budget batch can leave the run in a different phase until the next phase boundary; if strict call-pattern invariance at *every* observation is desired, charge a round per call inside `invokeBatch` or defer phase closure to an explicit `end_phase`.
2. Add a metamorphic relation to `src/farmbench/validity/metamorphic.ts` that drives a fixed seed through two call patterns and asserts equal `stateHash` and `scoreFarmRun` output (the nightly harness currently only compares two identical runs — see `evidence.md`).
3. Keep the `callId + content-digest` key; do not reintroduce a bare callId key, which would let a reused id replay a stale envelope.
