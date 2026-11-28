# Stage 4 — Queen failure (winter colony survival)

**Intent.** A failed/queenless colony should lose population and `manage_bees requeen` should recover it (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `queenCheckpointDays = [1,120,240]` with per-checkpoint probability `1-(1-0.175)^(1/3)` (`bees.ts:951-973`; `apiary.json:24`). Queenless colonies lose population at `queenlessMortalityRate = 1-(1-0.075)^(1/(7*4))` (`:974-975`). `manageBeesRequeue` (`registry-livestock-bees-actions.ts:726`) starts a recovery period (`requeening_recovery_days=25`, `apiary.json:26`); `bees.ts:944-950` flips `recovering → queenright` once `requeenUntilTick` passes.

**Findings.**
- **Medium (F37-03) [S]** — the day-1 checkpoint can make a colony queenless before the agent can act on its first observation. **Fix:** move first checkpoint to day 30.

**Resolved:** queen failure, queenless population loss and requeening recovery are live and calibrated — confirmed.
