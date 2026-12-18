# Phase budgets, Night gates, locks, and telemetry

Docs: `lat.md/simulation.md#Phase clock`; `lat.md/tools.md#Dispatcher sessions`; `lat.md/runner-internals.md#Guards, limits, and validation`, `#Phase control and reflection`; `lat.md/tool-domains.md#Result codes`.

Source: `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/runner/dispatcher.ts#invokeToolCore`/`#closePhaseAtRoundLimit`/`#sessionOperatorTelemetry`, `src/farmbench/runner/invoke-guards.ts`.

## Round budget - runtime-probed

`PHASE_WINDOWS` publishes morning/afternoon/evening `maxRounds: 10`, Night `maxRounds: 0`, `MAX_REFLECTION_ROUNDS = 10`, `MAX_ROUNDS_PER_DAY = 40` (`clock.ts:20-58`).

Probe: nine `get_finance` reads in the morning returned `roundsUsed` 1..9 and `roundsLeft` 9..1. The tenth round is where `closePhaseAtRoundLimit` fires (`dispatcher.ts:776-836`): it advances the phase through the real tick, resets `roundsUsed`, and clears failure counts, locks, idempotency and callId fingerprints. The guard at `dispatcher.ts:1093-1106` returns `ROUND_BUDGET_EXHAUSTED` once `roundsUsed >= maxRounds`, except `end_phase`/`end_day`. Executing the tenth call itself is expensive because it performs a real phase tick; that execution was not repeated under the shared heavy CPU load (see [verification.md](verification.md)), but the code path is unambiguous.

`lat.md/simulation.md#Phase clock` matches the source: a phase is auto-closed at the limit and cannot be silently left uncommitted.

## Night gates - runtime-probed (including one mismatch)

The clock was positioned at a valid Night clock and calls were dispatched:

| call | result |
|---|---|
| `plant_field` (mutation) | `PHASE_NOT_ALLOWED` - `night is non-interactive; commit actions before end_phase` |
| `get_finance` (read-only) | `OK` |
| `plant_field` with `dry_run: true` | **`PHASE_NOT_ALLOWED`** (documented as callable) |

The phase gate at `dispatcher.ts:1178-1192` runs before the dry-run wrapper and before `toolAcceptsDryRun` is consulted (`dispatcher.ts:1208`). `lat.md/tools.md` (`dry_run` previews remain callable at Night) and `lat.md/simulation.md#Phase clock` therefore overstate what the code does for phase-gated mutation tools. In a real provider session `availableToolsForState` also hides those tools at Night, so the preview is unreachable two ways. Reported as D7-1.

Phase-advance tools (`end_phase`, `end_day`) stay callable because they are exempted from the budget/night mutation rules; `advance_one_day` is horizon-checked (`dispatcher.ts:1456-1476`).

## 3-strike lock - runtime-probed

Identical failing calls (`get_zone_detail {zoneId:'Z-99'}`) returned:

1. `ZONE_NOT_FOUND`
2. `ZONE_NOT_FOUND`
3. `LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`, `clearingPhase: 'evening'`, `expectedRecoveryTick: 42`
4. `LIMIT_REACHED` again

The failure key is `name:<canonicalHash({args})>` (`dispatcher.ts:1145`), so key order cannot evade the lock, and the lock clears on phase transition (`closePhaseAtRoundLimit` clears `lockedCalls`/`failureCounts`, as do the end-day paths). `sessionOperatorTelemetry` published one `phaseLocks` row. It reported `failureCount: 2`, not 3, because the lock branch checks `current >= 2` and returns without incrementing (`dispatcher.ts:1150-1167`); the map never records the third failure. Reported as D7-2.

## Bankruptcy gate - source-verified

`invokeToolCore` checks the shared `bankruptcyReason` before dispatch and blocks calls for which `isTerminatedCallBlocked` holds, while `reflect` and read-only tools remain allowed (`invoke-guards.ts#isTerminatedCallBlocked`, `lat.md/runner-internals.md#Guards, limits, and validation`). No bypass was found in source; not runtime-probed (would need a bankrupt state).

## Telemetry

`sessionOperatorTelemetry` reports phase, rounds used/left, tool and error counts, queued/unfinished work orders, capacity, transcript length, `phaseLocks`, seed and rollup-cache/spatial scope. It sorts locks with `localeCompare` (`dispatcher.ts:640`) - telemetry is not hashed, so this is cosmetic but inconsistent with the `compareCodeUnits` rule used on hashed paths (Info).

## Verdict

Budgets and Night mutation gate: **guarded** (runtime-probed). Dry-run-at-Night promise: **not honoured** (runtime-probed). 3-strike lock: **guarded**, telemetry count off by one (runtime-probed).
