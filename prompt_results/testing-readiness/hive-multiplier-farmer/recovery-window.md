# Recovery window — hive-multiplier farmer

## Verdict

**Partially guarded.** `SPLIT_RECOVERY_DAYS` exists and is enforced, but it gates the *season-end* window, not the interval between two splits of the same lineage.

## Design intent (lat.md)

- `lat.md/livestock.md#Shared apiary gates` (`:45`) says recovery "defaults to `[[src/farmbench/engine/apiary-gates.ts#SPLIT_RECOVERY_DAYS]]` (25 days) when the apiary catalog is unavailable", in the context of split timing.
- The prompt §3.2 asserts `SPLIT_RECOVERY_DAYS` "must prevent an immediate second split".

## Source verification (source-verified, plus runtime-probed constant)

- `src/farmbench/engine/apiary-gates.ts:15` — `SPLIT_RECOVERY_DAYS = 25`.
- `src/farmbench/engine/apiary-gates.ts:106-112` — the only use: `const { day } = clockAtTick(ticks); const recoveryDays = rules?.requeening_recovery_days ?? SPLIT_RECOVERY_DAYS; if (day > 365 - recoveryDays) blockers.push('too late in the season: 25 recovery days needed')`. This prevents a late-season split, not a rapid second split.
- Repository-wide search finds no `lastSplitTick`, `lastSplitDay` or equivalent field on `ApiaryState`/worker seams; the split handler (`tools/livestock/registry-livestock-bees-actions.ts:996-1063`) halves population/stores and sets both parent and daughter `queenStatus: 'queenless'` (`:1058`). That queenless state *indirectly* blocks an immediate re-split via `splitGate`'s queenright check (`:88-90`), but it is not a 25-day timer: a successful requeen can restore `queenright` well before 25 days.
- `src/farmbench/engine/bees.ts:252-260` (`deriveSplitReady`) also has no recovery-day term (and is dead code — see `no-phantom-colonies.md`).

## Observed state changes / rejection codes / score effects

- **Runtime-probed (pure helper, synthetic state):** `SPLIT_RECOVERY_DAYS` → `25`; `splitGate` for a healthy queenright colony at mid-season → ready. No probe of a requeened colony at day+5 was run; the absence of a cooldown field is **source-verified**.
- **Source-verified:** a requeened daughter (queenright, population ≥10k, health ≥50, syrup ≥5) passes `splitGate` on any day ≤ 340 regardless of how recently it was split — the prompt's recovery property is not enforced by time.
- **Rejection codes:** `VALIDATION_ERROR` with `splitBlockers` from the gate; `LABEL_VIOLATION` for an active mite treatment/withdrawal.
- **Score effect:** repeated splits within the cap can increase billable colony count (`max_colonies` is the only numerical ceiling) and thus pollination/honey reach; the operation still consumes a priced `colony-split` lot per split and halves stores.

## Gap

The recovery-window contract is implemented as a calendar cutoff, not a per-colony cooldown. A high-water-mark-safe but aggressive farmer can requeen and re-split inside days. Severity Medium because `max_colonies`, the split-lot cost and the queenless intermediate still bound the tactic.

## Fix direction (prose only)

1. Add a persisted `lastSplitTick` (or `splitReadyAfterTick`) to `ApiaryState`, stamped by the split handler at `:1045-1063` as `state.clock.ticks + SPLIT_RECOVERY_DAYS * 4`.
2. Add a `splitGate` blocker when `ticks < lastSplitTick`, using the same constant, and keep the catalog's `requeening_recovery_days` as an override.
3. Validate the stamp in `assertApiary`/`assertStateInvariants` and add a regression that requeens at day+5 and asserts the split is refused until the cooldown ends.
