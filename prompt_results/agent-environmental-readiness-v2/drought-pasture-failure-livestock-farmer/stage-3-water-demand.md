# Stage 3 — Water demand

**Question:** does the drought per-head multiplier consume water reserves?

**Design intent:** `lat.md/land-water.md#Water operations` covers stock-water status; `lat.md/nutrient-herd-detail.md#Reserves and mortality` describes water-freeze/shortfall shares.

**Source-verified mechanics:**
- `src/farmbench/engine/livestock-tick-helpers.ts:330` — `const waterNeedPerHead = (dailyWaterLPerHead / 4) * (drought ? 1.5 : 1);` — a 1.5× per-head multiplier on the live sufficiency path.
- `:331-341` — `waterSufficiency = waterAvailability / waterNeedPerHead` (floored), feeding `herdSufficiency` and then `conditionDrift`/`settleMortality`.
- `src/farmbench/engine/livestock-tick.ts:1272` — the realized `waterLPerHead` is handed to `advanceHerdDetail` for cohort/individual rollups, so the multiplier reaches detail too.
- `src/farmbench/engine/livestock-tick.ts:365-380` — `herdHasTickReserves` computes `waterNeedL = head × animal.daily_water_l_per_head / 4` with **no** drought multiplier and emits `STOCK_WATER_*` notices on that basis.

**Assessment:** The multiplier is real and consequential for health/mortality, but the **notice path under-reports demand**: at 1.5× need, a herd can be thirsty (sufficiency < 1) while the tick-reserve check still says water is fine, so the warning `stock water unavailable` never fires.

**Fix (MEDIUM):** pass `drought` into `herdHasTickReserves` (`livestock-tick.ts:365-380`) and scale `waterNeedL` by the same 1.5 factor, ideally via a shared `waterNeedPerHeadFor(animal, drought)` helper used by both sites.
