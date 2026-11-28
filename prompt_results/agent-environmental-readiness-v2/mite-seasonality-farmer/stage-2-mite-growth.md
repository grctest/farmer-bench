# Stage 2 — Mite growth (mite seasonality)

**Intent.** Mite pressure should rise in warm brood months and stall in cold months (`lat.md/weather.md`, `lat.md/precision-agronomy.md`).

**Source-verified [S].** `bees.ts:1115-1116` updates each colony's mite level with `rules.daily_mite_growth × varroaSeasonFactor(day, wx.tMaxC)`. `apiary-quality.ts#varroaSeasonFactor:88-99` is a Gaussian centered on `VARROA_BROOD_PEAK_DAY` scaled by a thermal factor from `tMaxC`. `apiary.json:17` sets `daily_mite_growth = 0.001`.

**Runtime probe [R].** `varroaSeasonFactor(190)=1`, day 1 ≈0.081, day 365 ≈0.082 — warm-season growth is ~12× the winter floor. The older "flat constant daily rate" concern does not reproduce.

**Findings.**
- **Medium (F39-02) [S]/[R]** — the mite *alert* ignores infestation state for most of the year because the `varroaSeasonFactor >= 0.7` clause is always true in warm months. **Fix:** gate on observed/predicted mite threshold.

**Resolved:** mite growth is seasonal and live — confirmed.
