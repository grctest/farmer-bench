# Stage 6 — Honey impact (hive-siting hazards)

**Intent.** Lethal siting hazards should reduce colony strength, honey gain and saleable honey (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `siting.hazardFactor` and `siting.colonyHealthPerDay` are applied in `bees.ts:1052-1115`: siting hazard reduces health and the placed-hive honey multiplier; spray drift adds health loss (`:1021-1051`). `updateColony:325` scales honey gain with health/population; graded lots settle via `buyerChannelGate`.

**Runtime probe [R].** stock site hazard 0.25 / 1.5 health-per-day vs safe site 0 / 0 — a real divergence in colony strength and thus honey output.

**Findings.**
- **Medium (F41-03) [S]** — stock/water hazard is not proximity-graded, so a hazardous site far from neighbours is penalized the same as one right beside them. **Fix:** apply proximity.
- **Low (F41-04) [S]** — current hazard factor absent from `get_apiary_quality`. **Fix:** add it.

**Resolved:** siting hazards reduce colony strength and honey gain — confirmed live.
