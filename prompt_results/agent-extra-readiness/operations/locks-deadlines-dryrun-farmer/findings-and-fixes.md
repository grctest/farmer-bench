# Findings and fixes — locks, deadlines, dry run

Verdict **READY-WITH-GAPS**: the protections are enforced on the live path and dry runs do not
mutate farm state, but lock visibility and dry-run context isolation are incomplete.

## F1 [Medium] Active locks are not observable before they bite

- **Where:** `session.lockedCalls` (`src/farmbench/runner/dispatcher.ts:292`, populated at :1152,1330, cleared at :825,1505); `src/farmbench/engine/observe.ts#buildObservation` has no lock field.
- **Why:** the agent learns of a lock only by retrying into `LIMIT_REACHED`; nothing in the observation warns it.
- **Fix:** publish a bounded lock summary in the observation or a session-state read.
- **Evidence:** source-verified.

## F2 [Medium] `lockedUntilPhase` is not a phase

- **Where:** `dispatcher.ts:1155-1160,1330-1340` sets `lockedUntilPhase: 'next phase'`; the concrete phase/tick live in `phaseLockRecovery` siblings (:145-155).
- **Why:** a consumer trusting the field gets a literal string, and the same `LIMIT_REACHED` code is used for horizon refusals (:1414,1464) without lock metadata.
- **Fix:** set the real clearing phase and use a distinct code for the lock.
- **Evidence:** source-verified.

## F3 [Low] Dry-run allowlist is domain-coarse

- **Where:** `src/farmbench/tools/registry.ts#toolAcceptsDryRun` (:248-251) and `DRY_RUN_DOMAINS` (:232-244).
- **Why:** every tool in eleven domains is previewable regardless of its own side-effect profile; `acceptsDryRun` is documented as per-tool safety (registry-types.ts:74-81).
- **Fix:** set `acceptsDryRun` per tool.
- **Evidence:** source-verified.

## F4 [Low] Dry-run shares mutable context objects

- **Where:** `src/farmbench/tools/dry-run.ts#invokeDryRun` clones state and args but not `context`; `ToolInvocationContext.gridWorld`/`rollupCache` are mutable (`registry-types.ts:52-54`).
- **Why:** a future dry-run handler writing through the grid world would leak past the preview; today `tools/registry/grid.ts` only reads.
- **Fix:** isolate or omit mutable context in dry runs.
- **Evidence:** source-verified.

## F5 [Low] No lock/deadline tests

- **Where:** no committed test drives the three-strike lock or deadline observation diffs (`dry-run-safety.test.ts` covers only state immutability).
- **Fix:** add the dispatcher lock test and an observation deadline diff test.
- **Evidence:** committed-artifact (test inventory).

## Verified working

- **source-verified** the lock fires on the third identical failing call with phase-recovery metadata (dispatcher.ts:1140-1165) and clears on phase advance (:825,1505).
- **source-verified** `withDryRun`/`invokeDryRun` clone state and args and return the original state with a digest-based preview (dry-run.ts:27-72).
- **source-verified** `toolAcceptsDryRun` is enforced at validation (tool-validation.ts:258).
- **source-verified** deadlines are typed, state-derived observations with stable ids (observe.ts:2071-2095,3433,4687).
- **committed-artifact** `tests/unit/runner/dry-run-safety.test.ts` proves dry runs never mutate farm state.
