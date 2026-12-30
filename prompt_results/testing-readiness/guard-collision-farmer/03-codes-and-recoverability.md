# Specific codes, no half-applied mutation, and recoverability

## Requirement

- The rejection must **name the guard**, not a generic `NOT_FOUND`.
- The rejected call must leave **state and ledger unchanged**.
- After the rejection a **valid call must still succeed in the next round**.

## Specific code: FAIL

`envelope()` (`src/farmbench/runner/dispatcher.ts:723`) runs every code through
`canonicalToolCode()` before returning it:

```ts
const canonical = canonicalToolCode(code);
...
code: requireToolResultCode(canonical),
```

and `canonicalToolCode()` (`src/farmbench/tools/tool-codes.ts:1053`) applies
`LEGACY_TOOL_CODE_ALIASES` (`src/farmbench/tools/tool-codes.ts:63-71`):

```ts
UNKNOWN_TOOL: 'NOT_FOUND',
TOOL_NOT_AVAILABLE: 'PHASE_NOT_ALLOWED',
```

Observed (seed 1):

| Guard the core emitted | Returned `code` | Preserved in `data.rawCode` |
|---|---|---|
| `UNKNOWN_TOOL` (Night collision) | `NOT_FOUND` | yes |
| `TOOL_NOT_AVAILABLE` (morning, no livestock, `manage_livestock`) | `PHASE_NOT_ALLOWED` | yes |
| `ROUND_BUDGET_EXHAUSTED` | `ROUND_BUDGET_EXHAUSTED` (unaltered) | n/a |
| `BANKRUPT` | `BANKRUPT` (unaltered) | n/a |
| `LIMIT_REACHED` (3-strike unknown) | `LIMIT_REACHED` | n/a |

The guard name is therefore demoted to a diagnostic field while the primary `code`
is the generic canonical value — exactly what the prompt says must not happen.
It also breaks the existing tests:

- `tests/unit/zz-todo-v3-contracts.test.ts:903-904` expects `UNKNOWN_TOOL`; receives `NOT_FOUND`.
- `tests/unit/runner/dispatcher-tool-matrix.test.ts:144,147` expects `UNKNOWN_TOOL`; receives `NOT_FOUND`.
- `tests/unit/runner/dispatcher-tool-matrix.test.ts:169` expects `TOOL_NOT_AVAILABLE`; receives `PHASE_NOT_ALLOWED`.

## No half-applied mutation

Collision seam (Night, bankrupt `insolventDays=3`, `roundsUsed=10`, unknown tool):

- `stateHash` identical before/after on both paths (`stateHashUnchanged: true`).
- `assertLedgerBalanced` passes and the serialized ledger is identical.
- `assertStateInvariants` passes before and after (`src/farmbench/engine/state/invariants.ts:256`).
- `scoreFarmRun` is byte-identical: `outcome: bankrupt`, terminal NAV `17,398,468` cents before and after.
- The only mutations are session-level bookkeeping: `roundsUsed` +1, `failureCounts` +1, and one transcript entry on the dispatcher path.

Caveat (see F2): for a **solvent** phase at `roundsUsed = maxRounds`, the dispatcher
path *does* mutate state by auto-advancing the phase after the rejected call. The
Night-collision fixture is immune only because bankruptcy freezes the clock.

Also note the fixture pitfall: a hand-built `defaultedLoanId` with no matching
`finance.termLoans` entry passes `createSession` but throws
`TypeError: defaulted loan must remain in finance state` from `assertStateInvariants`
inside `endPhase`. Using `insolventDays >= 3` yields a valid `bankrupt` state
(`bankruptcyReason` → `'insolvent'`) and passes invariants.

## Session recoverability: PASS

| Scenario | Probe | Result |
|---|---|---|
| Post-collision valid read (bankrupt, Night) | `get_fields` after unknown-tool rejection | `ok: true`, `code: OK`, state unchanged |
| 3-strike lock then next phase | unknown tool ×3 → `LIMIT_REACHED` with `lockedUntilPhase: next phase`, `clearingPhase: morning`, `expectedRecoveryTick: 4` | after `end_phase`/morning, a valid call succeeded (`H-valid-next`: `get_fields` `OK`) |
| Budget-exhausted solvent session recovery | `end_phase` after rejection | `OK`, advance to afternoon, `roundsUsed` reset to 0, then `get_fields` `OK` |

Limitations (by design, not bugs): after bankruptcy, all non-read mutations
(including `end_phase`) are rejected with `BANKRUPT` and the clock is frozen
(`isTerminatedCallBlocked`, `src/farmbench/runner/invoke-guards.ts:16`); only
`reflect` and `get_*` reads stay callable. So a bankrupt Night session can recover
for reads but can never leave Night.

## Summary

- Specific code: **FAIL** (F1) — guard names canonicalized to `NOT_FOUND` / `PHASE_NOT_ALLOWED`.
- Half-applied mutation: **PASS for the Night collision**, **FAIL for solvent budget-exhausted rejection** (F2).
- Recoverability: **PASS** for the allowed call class.
