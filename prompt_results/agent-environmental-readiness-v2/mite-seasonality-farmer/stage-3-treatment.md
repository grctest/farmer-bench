# Stage 3 — Treatment (mite seasonality)

**Intent.** `manage_bees treat` with efficacy and withdrawal should really reduce mites and impose a withdrawal period (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `manageBeesTreat` (`registry-livestock-bees-actions.ts:449`) is routed and gated by `get_bee_treatment_guard`. `apiary.json:20-23` supplies `mite_treatment_days 42`, `mite_post_treatment_withdrawal_days 14`, `mite_immediate_efficacy 0.83`, `mite_cumulative_efficacy 0.92`. Withdrawal state is persisted as `honeyWithdrawalUntilTick` (`bees.ts:648-651` in quality) and blocks honey trade (`registry-apiary-harvest.ts:254-260`).

**Runtime probe [R].** Effective dose reduces mite level by the immediate/cumulative efficacy bands; a treated colony carries a 42+14 day withdrawal hold on its honey lots.

**Findings.**
- **Low (F39-04) [S]** — the 56-day hold is a hard season-level commitment with no exact sale-block date in the guard/quality tools. **Fix:** surface the computed sale-block tick/day.

**Resolved:** treatment is routed, functional and gated — confirmed live.
