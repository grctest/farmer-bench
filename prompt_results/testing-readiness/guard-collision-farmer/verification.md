# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. **Runtime not re-probed:** no provider, test suite, check chain
or `lat` CLI was run.

## What was verified

- Both `invokeTool` (`dispatcher.ts:961`) and `invokeDirectTool`
  (`scripted.ts:1370`) call `invokeToolCore`.
- Actual guard order in `invokeToolCore`: budget → serializability → payload →
  unknown tool/3-strike → declared phase → external labor → dry_run →
  undefined args → Night phase → prerequisite → bankrupt → availability →
  lock.
- `isTerminatedCallBlocked` exempts `reflect` and `get_*`
  (`invoke-guards.ts:18-20`).
- `assertStateInvariants` is called after commit (`dispatcher.ts:1520`), in
  `runTick` (`tick.ts:117`), and at facade boundaries (`facade.ts:218,278,337`).
- `classifyFailure` precedence: harness → interrupted → provider → agent →
  prompt mismatch → malformed+empty → no-action → agent_failure
  (`failure-classification.ts:47-65`).
- `canonicalToolCode` normalizes canonical codes and legacy aliases, passing
  unknown strings through (`tool-codes.ts:898-903`).
- `validateToolArgs` normalizes keys, rejects unsupported `dry_run`, and uses
  the shared Ajv instance (`tool-validation.ts:106-157`).

## What was not verified

- No collision state was actually constructed and invoked; the winning code is
  reasoned from source order, not observed.
- Batch rollback was read from docs and the snapshot module's contract, not
  executed.
- Ledger-unchanged-on-rejection is inferred from the guard-return structure, not
  measured.

## rg queries used

- `ROUND_BUDGET|PAYLOAD_TOO_LARGE|UNKNOWN_TOOL|TOOL_NOT_AVAILABLE|BANKRUPT|PHASE_NOT_ALLOWED|LIMIT_REACHED|invokeToolCore|isTerminatedCallBlocked` in `runner/dispatcher.ts`.
- `export function endPhase|runTick|bankruptcyReason|assertStateInvariants|canonicalToolCode|classifyFailure|validateToolArgs`.
- `assertStateInvariants` across `src/farmbench`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 3 findings; parity/integrity/recovery stages |
| committed-artifact | design docs |
| runtime-probed | 0 |
| historical | 0 |

## Verdict

Partially functional. 1 Medium, 2 Low.

## Enhancement pass

Re-verified against current source in the enhancement batch:

- Read `src/farmbench/runner/invoke-guards.ts` (whole file, 20 lines),
  `src/farmbench/runner/dispatcher.ts:990-1650` (`invokeToolCore` guard order,
  handler invocation, post-commit invariant, failure bookkeeping),
  `lat.md/runner-internals.md:23-37` and `lat.md/tools.md:17-24`.
- Greps: `invokeToolCore`, `isTerminatedCallBlocked`, `splitGate`-style symbol
  lookups on the dispatcher (the environment's grep is intermittently flaky, so
  each hit was confirmed by a direct read).
- F47-1 was **corrected**: the mismatch is real but documentation-only, so it
  was re-graded Medium -> Low. F47-2 and F47-3 were **confirmed** at the cited
  lines. No new defect was found in the guard ordering, parity, mutation or
  recovery paths.
- Evidence classes: all re-checked claims `source-verified`; `runtime-probed`
  0; `committed-artifact` only for the design-doc contract text.
- Not re-probed: an actual four-condition collision call; the winning-code
  claim remains reasoned from source order.
