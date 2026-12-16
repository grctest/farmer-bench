# Findings and fixes — Night mutation gate

Verdict **READY-WITH-GAPS**: the Night gate is live at the single dispatcher choke point and
cannot be bypassed by aliases or batches. The documented dry-run exemption is not implemented.

## F1 [Medium] Dry run is blocked at Night for mutating tools

- **Where:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` night gate (dispatcher.ts:1250-1270). `rejectionRead` comes only from `src/farmbench/tools/registry-types.ts#isReadOnlyTool` (`readOnly === true` or `get_*`).
- **Why:** `lat.md/simulation.md#Phase clock` promises that "`dry_run` previews (which run on cloned state) ... remain callable" at Night, but `tools/dry-run.ts#invokeDryRun` is reached only after the gate; a mutating tool with `dry_run: true` is refused with `PHASE_NOT_ALLOWED`. `advance_one_day` survives only because of a special case at dispatcher.ts:1383.
- **Fix:** in `invokeToolCore`, treat `asRecord(args)['dry_run'] === true && toolAcceptsDryRun(name)` as read-only for the Night gate, and add a Night dry-run dispatcher test.
- **Evidence:** source-verified (gate order) + committed-artifact (`lat.md/simulation.md#Phase clock`).

## F2 [Low] Declared-phase gate precedes the Night read exemption

- **Where:** `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` called from `invokeToolCore` (dispatcher.ts:1176) before the Night check.
- **Why:** a read-only tool that does not declare `N` is refused at Night even though reads are documented to survive; only tools declaring `'*'` or `N` pass.
- **Fix:** allow read-only tools whose declaration omits Night, or require all `get_*` tools to declare `'*'` and assert it in the registry.
- **Evidence:** source-verified.

## F3 [Low] Two different `PHASE_NOT_ALLOWED` payload shapes

- **Where:** dispatcher.ts:1176-1195 (`declaredPhase`, `enablingTool`) vs dispatcher.ts:1250-1270 (`reason`, `enablingTool`).
- **Why:** agents branching on the error payload must handle both variants for the same code.
- **Fix:** one rejection helper with a stable `reason` field plus optional `declaredPhase`.
- **Evidence:** source-verified.

## F4 [Low] No Night-gate test coverage for the documented exemptions

- **Where:** `tests/unit/runner/dry-run-safety.test.ts` (no Night case), `tests/unit/runner/dispatcher.test.ts:401` (Night log only).
- **Why:** a regression in the Night gate or dry-run exemption would not fail a committed test.
- **Fix:** add `tests/unit/runner/night-gate.test.ts` covering mutation block, read survival, dry-run survival, phase advance and batch re-entry.
- **Evidence:** committed-artifact (test inventory).

## Verified working

- **source-verified** the Night gate applies in `invokeToolCore` for every call (dispatcher.ts:1250).
- **source-verified** aliases resolve to the canonical tool before the gate (registry.ts:952-956).
- **source-verified** `invokeBatch` re-enters `invokeToolInternal` per call (dispatcher.ts:1765-1810).
- **source-verified** `invokeDryRun` clones state and returns the original state untouched (dry-run.ts:27-60).
