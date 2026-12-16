# Guard order contract

## What the design promises

`src/farmbench/runner/invoke-guards.ts` (module docstring) and `lat.md/runner-internals.md#Guards, limits, and validation` publish one order for both entry points:

`ROUND_BUDGET_EXHAUSTED -> PAYLOAD_TOO_LARGE -> UNKNOWN_TOOL -> TOOL_NOT_AVAILABLE -> BANKRUPT -> PHASE_NOT_ALLOWED -> LIMIT_REACHED`

## What `invokeToolCore` actually evaluates (source-verified, dispatcher.ts:1084-1524)

| # | Branch | Code returned |
|---|---|---|
| 1 | `maxRounds > 0 && roundsUsed >= maxRounds` (except `end_phase`/`end_day`) | `ROUND_BUDGET_EXHAUSTED` |
| 2 | args not JSON-serializable | `VALIDATION_ERROR` |
| 3 | `argsBytes > MAX_ARGS_BYTES` | `PAYLOAD_TOO_LARGE` |
| 4 | unknown/not agent-admitted tool, and 2 prior identical failures | `LIMIT_REACHED` |
| 5 | unknown/not agent-admitted tool | `UNKNOWN_TOOL` |
| 6 | tool's declared phase excludes current phase | `PHASE_NOT_ALLOWED` |
| 7 | external labor disabled | `EXTERNAL_LABOR_DISABLED` |
| 8 | unsupported `dry_run`, `undefined` args | `VALIDATION_ERROR` |
| 9 | night is non-interactive and call mutates | `PHASE_NOT_ALLOWED` |
| 10 | missing prerequisite domain | `TOOL_NOT_AVAILABLE` |
| 11 | `bankruptcyReason(state) !== null` and call is terminated-blocked | `BANKRUPT` |
| 12 | tool not in `availableToolsForSession` | `NO_CREW` or `PHASE_NOT_ALLOWED` |
| 13 | two prior identical failures | `LIMIT_REACHED` |
| 14 | shape/schema/ignored-arg validation | `VALIDATION_ERROR` |

## Divergences

1. **Phase before bankruptcy.** Branches 6 and 9 run before branch 11, so a mutation on a bankrupt farm at Night (or out of its declared phase) reports `PHASE_NOT_ALLOWED`, not `BANKRUPT`. The docs say `BANKRUPT` precedes `PHASE_NOT_ALLOWED`.
2. **Prerequisite before bankruptcy.** Branch 10 runs before branch 11, so a livestock tool on a bankrupt farm with no herd reports `TOOL_NOT_AVAILABLE`.
3. **Lock before unknown.** Branch 4 turns the third identical unknown-tool call into `LIMIT_REACHED`, reversing the documented `UNKNOWN_TOOL -> ... -> LIMIT_REACHED` order.
4. **Round budget disabled at Night.** Branch 1 requires `maxRounds > 0`; Night has zero rounds, so the round-budget guard never fires there and branch 9 becomes the winner.

Note that a "collision" is precedence, not simultaneity: each branch returns immediately, so only one code is ever produced. The list above is the contract an operator should read.

## Verdict

The precedence is deterministic and shared, but the published order is inaccurate. Either re-order the checks to match the docstring or correct the docstring and `lat.md/runner-internals.md`.
