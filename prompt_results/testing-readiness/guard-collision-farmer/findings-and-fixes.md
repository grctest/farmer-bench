# Findings and fixes - guard-collision farmer

Severity-ranked. No guard weakened, no fixture edited.

## F1 - MEDIUM: published guard precedence does not match `invokeToolCore`

- Where: contract in `src/farmbench/runner/invoke-guards.ts` (module docstring) and `lat.md/runner-internals.md#Guards, limits, and validation`; implementation `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1084-1524).
- Why it matters: the documented order is `ROUND_BUDGET -> PAYLOAD_TOO_LARGE -> UNKNOWN_TOOL -> TOOL_NOT_AVAILABLE -> BANKRUPT -> PHASE_NOT_ALLOWED -> LIMIT_REACHED`. The code puts the declared-phase check (1178) and the Night non-interactive check (1242) before `BANKRUPT` (1285), puts the prerequisite check (1264) before `BANKRUPT`, turns the third identical unknown-tool call into `LIMIT_REACHED` (1151-1166), and disables the round-budget guard at Night (`maxRounds > 0`, 1093). An auditor comparing paths gets a stable code, but not the documented one.
- Fix: either move the `BANKRUPT` check above the phase/prerequisite checks and the strike lock below the unknown-tool branch, or update the docstring and `lat.md/runner-internals.md` to the real order and state that the round-budget guard is inactive at Night (zero rounds).

## F2 - LOW: direct path has no idempotency or transcript

- Where: `src/farmbench/runner/scripted.ts#invokeDirectTool` (1404-1418) vs `src/farmbench/runner/dispatcher.ts#invokeTool` (944-966).
- Why it matters: guard parity holds, but an identical direct call re-executes and can charge another round, while the dispatcher replays the cached envelope. The docs frame both paths as one contract; replay protection is dispatcher-only.
- Fix: state the wrapper difference in `lat.md/runner-internals.md`, or route direct calls through the same idempotency check when a call id exists.

## F3 - LOW: failed envelopes are cached on the single-call path

- Where: `src/farmbench/runner/dispatcher.ts#invokeToolInternal` (1069 `session.idempotency.set(cacheKey, final)` regardless of `ok`), contrasted with `invokeBatch` which caches only `result.ok` (1842-1855).
- Why it matters: a repeated failing call with the same call id replays the cached failure and never increments `failureCounts`, so the three-strike lock can be bypassed by replaying one id; conversely the cached rejection never re-evaluates after the underlying condition changes within the phase.
- Fix: cache only successful envelopes (matching `invokeBatch`), or include the failure count/round in the key.

## Checks that held

- Both paths return the same winning guard code because they share `invokeToolCore`.
- A rejected call leaves `FarmState` and the ledger unchanged; only session counters advance.
- `end_phase`/`end_day` remain callable after the round budget is spent; a new phase clears strikes, locks and idempotency.
- Bankrupt runs still allow `reflect` and read-only tools.
