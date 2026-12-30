# Per-tick invariant

## What the loop needs

Call `assertStateInvariants` at each validated tick and record any duplicate-id failure; a violation must surface as a fail-fast error to the agent, not be swallowed.

## Source trace

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256) loops the ~85-domain `STATE_INVARIANT_DOMAINS` (line 129); `{domain:'unique ids', check: assertUniqueIds}` is entry 3 (line 142).
- Call sites (verified): `runner/dispatcher.ts:1660` (every mutating tool commit with changed state), `engine/tick.ts:122` (when `options.validate`), `engine/facade.ts:337` (Night close), `persistence/snapshot-storage.ts:378` (persisted read), `persistence/run-manifest.ts:119`, `cli/commands/verify-run.ts:28`, `engine/effects.ts:117`, `engine/scheduler/index.ts:1601`, `engine/facade.ts:221/281/386`, `engine/scenario.ts:825`, `tools/registry/machinery-repair.ts:463`, `_elysia/app/src/routes/runs.ts:1050`.
- `assertSummaryInvariants` (line 282) — the cheap tier run on every tick — does **not** check unique ids.

## Probe (seed 1)

1. `assertStateInvariants(openingState)` → pass (no throw).
2. Duplicate a herd row in a cloned state (`livestock.push({...livestock[0]})`):
   - direct `assertStateInvariants` → `TypeError: state contains duplicate herd IDs`.
3. Corrupt a dispatcher session the same way, then call mutating `buy_livestock`:
   - result `{ok:false, code:'VALIDATION_ERROR', data:{reason:'INVARIANT_VIOLATION', message:'state contains duplicate herd IDs'}}`
   - state remains corrupt (commit aborted), proving fail-fast.
4. `stateUniquenessChecks` on a duplicate state reports `unique: false` with the duplicate id; this is how the Integrity desk surfaces it.

## What works

- The hub is live at the tool commit boundary and at Night close; a duplicate id is rejected and the agent sees an explicit `VALIDATION_ERROR / INVARIANT_VIOLATION`.
- `assertUniqueIds` also refuses a `workOrderIdSequence` behind live work-order ids (`invariants.ts:1519-1525`).

## What is broken / missing for an AI agent

- The every-tick summary tier skips uniqueness, so a duplicate introduced between validated boundaries is only caught at the next full-hub call.
- `assertNoticeStableIdReemission` (same-tick notice dedup) is gated behind `FARMBENCH_VALIDATE_SUMMARY` and therefore off by default.
- The hub error text names only the first failing collection; an agent must debug one at a time.

## Evidence class

`runtime-probed` (seed 1) + `source-verified`.
