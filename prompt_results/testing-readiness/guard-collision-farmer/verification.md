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
