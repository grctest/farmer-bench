# Stage 6 - Lifecycle and seasonal timing: right, too early, too late

**Verdict: partial.** The calendar is real (nectar 60-240, winter ration and assessments, queen checkpoints, split season cutoff, 45-day regrowth blackout that crosses the year boundary), and a 365-day horizon contains establish → treat → harvest → winter. But the split-recovery clock is unreachable (HB-02) and the prompt's "treatment due at day 42" is the treatment *duration*, not a calendar due date.

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Nectar season | `apiary.json` `nectar_season_start_day:60`, `end_day:240`; `bees.ts:1079-1081` | committed-artifact | season gate for nectar, winter ration and starvation
| Winter phase count | `bees.ts:1056-1060` - `(365-181)*4 = 736` ticks | source-verified | daily ration = rationKg·4/736·184 = full ration per winter
| Treatment clock | `mite_treatment_days:42` + `mite_post_treatment_withdrawal_days:14` (`registry-livestock-bees-actions.ts:678-681`) | source-verified | 42-day efficacy window, 56-day sale withdrawal - not a day-of-year due date (prompt wording)
| Queen checkpoints | `bees.ts:1154-1176` - days 30/120/240, morning only | source-verified | 3 annual draws
| Split season gate | `apiary-gates.ts#splitGate` - refuses after day `365 - recoveryDays` (`SPLIT_RECOVERY_DAYS:25`) | source-verified | too-late splits blocked
| Split recovery | `apiary-gates.ts:119-121` reads `entry.lastSplitTick`; `splitRecoveryUntilTick` (`:132-137`) has no caller | source-verified | blocker can never fire (HB-02)
| Regrowth window across years | `bloomBonusForField` / `apiaryObservationProjection` compare `year*365+day` ordinals | source-verified | a day-360 cut still blackouts day 20 next year
| Winter loss | `bees.ts:1584-1655` at day 365 Night | source-verified | one roll per colony, once per colony-year
| Horizon containment | 365-day run: establish day 1, treat any day, harvest evenings 60-240, winter loss day 365 Night, split before day 340 | source-verified | full cycle fits; a settlement signed for endDay 365 settles on the last Night

## Complete trace

- **Tool/schema.** No dedicated timing tool; `manage_bees` actions and `get_apiary_quality` readouts carry the clocks (`splitBlockers`, `winterRisk`, `beeFeedTicksRemaining`, `bloomCalendar`, `miteDynamics.treatmentWindowOpen`).
- **Handler/engine.** `splitGate` (shared by alert at `bees.ts:954`, observation `observe-views.ts:4426`, tool at `registry-livestock-bees-actions.ts:1033`), the apiary Night tick, and `winterLossFraction` (`calibrated-livestock.ts:584-601`: base 30% ±, +0.2·feed share, +0.25·mite share, +0.15 queenless, capped 0.9).
- **Scheduler/Night caller.** Apiary system every tick; winter loss only day 365 Night.
- **Persisted state/invariants.** `winterLossAppliedYearIndex`, `springSurvivors`, `lastSplitTick` (declared, never written), `requeenUntilTick`.
- **Observation.** `splitReady`/`splitBlockers`, `winterRisk`, `bloomCalendar`, `miteDynamics`.
- **Ledger/NAV.** Winter loss posts `losses`/`apiary` write-off and removes colonies from NAV.

## Stage findings

- **HB-02 (High):** split recovery never engages, so the published recovery blocker is dead and a colony can split again as soon as population allows.
- **HB-11 (Low):** the prompt's `deriveSplitReady` does not exist; `splitGate` is the current owner.
- Note: "treatment due at day 42" in the prompt is inaccurate - day 42 is the treatment window length. No alert forces treatment on a calendar day; the mite-threshold alert is the trigger.
