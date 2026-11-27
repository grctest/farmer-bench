# Stage 4 — Queen failure (winter-colony-survival)

**Intent.** Does queenless population loss and `manage_bees requeen` actually recover a failed queen?

**Source-verified chain.** `bees.ts:951-973`: at days 1/120/240, morning, a queenright colony rolls against `1-(1-0.175)^(1/3) ≈ 0.062` and becomes `queenless`. Queenless mortality is `1-(1-0.075)^(1/28)` per tick (`:974-975, 1119-1122`), and `winterLossFraction` adds 0.15 for queenless `bees.ts:1389-1391`. `manageBeesRequeue` (`registry-livestock-bees-actions.ts:742-854`) refuses non-queenless colonies, consumes a `requeening` inventory lot, sets `queenStatus:'recovering'` and `requeenUntilTick = ticks + 25*4` (catalog `requeening_recovery_days`), books cost to `apiary/chemical`. `bees.ts:943-950` flips `recovering → queenright` when the tick passes; `:1187-1201` regrows population toward `queenPopulationRecoveryCap`. `apiaryAlerts` publishes a high-severity queenless notice (`bees.ts:794-801`).

**Finding (Medium).** The day-1 morning checkpoint can queenless a colony before the agent has made any tool call, while the alert that would prompt requeening only appears after that tick. **Fix:** move the first checkpoint to day 30 or require at least one observed briefing before failure can roll.
