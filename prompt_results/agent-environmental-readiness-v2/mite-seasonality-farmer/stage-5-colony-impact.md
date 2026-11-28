# Stage 5 — Colony impact (mite seasonality)

**Intent.** Uncontrolled mites should weaken colonies, reduce honey gain and raise winter loss (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `updateColony` (`bees.ts:325`) applies mite-driven health debits at the `MITE_HEALTH_DEBIT_THRESHOLD` gate; mite alerts flag `miteLevel` above thresholds (`bees.ts:766-775`). `winterLossFraction` takes `miteLevel` at the day-365 loss roll (`bees.ts:1388`), so carryover compounds winter mortality. Honey gain scales with health/population in the forage path (`bees.ts:1090-1115`).

**Findings.**
- **Medium (F39-02) [S]/[R]** — because the summer mite alert is season-driven rather than infestation-driven, the agent receives no reliable early warning of a rising load before the health debit gate. **Fix:** gate alert on observed/predicted mite threshold.

**Resolved:** uncontrolled mites genuinely damage colonies and compound winter loss — confirmed live.
