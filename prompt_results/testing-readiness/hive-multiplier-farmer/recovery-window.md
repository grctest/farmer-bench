# Recovery window — hive-multiplier farmer

## Verdict

**Partially guarded.** `SPLIT_RECOVERY_DAYS` is only a season-end cutoff; there is no persisted per-colony cooldown.

## Design intent (lat.md)

`lat.md/livestock.md#Apiary` ties `SPLIT_RECOVERY_DAYS` to split readiness and the recovery window; prompt §3.2 requires it to prevent an immediate second split.

## Current-source verification

- **runtime-probed** `SPLIT_RECOVERY_DAYS` → `25`.
- **source-verified** `apiary-gates.ts:15` defines the constant; `:106-112` uses it only to reject splits when `day > 365 − 25` (season-end cutoff).
- **source-verified** a repository-wide check finds **no** `lastSplitTick` or `splitReadyAfterTick` field in `ApiaryState` or anywhere in `src/farmbench`. The split handler (`tools/livestock/registry-livestock-bees-actions.ts:996-1063`) sets both parent and daughter `queenless` after a split, which blocks an *immediate* second split indirectly, but a successful requeen can restore `queenright` well before 25 days.
- **source-verified** `max_colonies` and the priced `colony-split` lot bound the tactic, so this is Medium rather than High.

## Observed state changes / rejection codes / score effects

- **source-verified:** a requeened colony split again within days is not blocked by a persisted cooldown; only the generic health/population/syrup/withdrawal/season blockers apply.
- **Rejection codes:** `VALIDATION_ERROR` with `splitBlockers` for the generic gate, `CAPACITY_EXCEEDED`, `INSUFFICIENT_INVENTORY`; no dedicated recovery code.
- **Score effect:** each successful split transfers value (no mint), but it can inflate billable hive count early — the economic reason this matters.

## Gap

The recovery window is a calendar cutoff, not a real cooldown. A requeen at day 5 can re-split, defeating the documented "wait for recovery" intent.

## Fix direction (prose only)

1. Persist `lastSplitTick` on `ApiaryState`, stamped by the split handler as `clock.ticks + SPLIT_RECOVERY_DAYS × 4`.
2. Add a `splitGate` blocker while `ticks < lastSplitTick`, with catalog `requeening_recovery_days` as override.
3. Validate the stamp in `assertApiary`/`assertStateInvariants` and add a requeen-at-day-5 regression.

**Evidence: source-verified + runtime-probed constant.**
