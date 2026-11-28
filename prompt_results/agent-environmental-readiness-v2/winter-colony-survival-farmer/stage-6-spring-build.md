# Stage 6 — Spring build (winter colony survival)

**Intent.** Surviving colonies should drive honey flow and pollination contracts in spring (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** Survivors are written back with `springSurvivors` and `winterLossAppliedYearIndex` at `bees.ts:1413-1417`. Honey gain scales with `colony.population`/`healthPct` in `updateColony` (`bees.ts:325`) and the forage path (`:1090-1115`). Pollination settlement counts only live delivered colonies (`bees.ts:1460-1480`).

**Runtime probe [R].** Under the calibrated 30 % loss midpoint, 10 hives → 7 survivors by expectation, propagating into ~7 hive-equivalents of spring honey/pollination capacity.

**Findings.**
- **Medium (F37-02) [S]** — because survivors come from per-colony rolls rather than the calibrated expectation, realized spring build can diverge from the published loss band. **Fix:** align settlement with the calibrated curve.

**Resolved:** spring survivor propagation into honey flow and contracts is live.
