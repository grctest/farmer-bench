# Stage 2 — Lactation (v4)

**Intended behavior (lat.md).** Daily milk follows a 305-day Wood curve with a managed dry period; the agent should see lactation day and dry-off timing (`lat.md/livestock.md#Dairy and processing`).

**Works now.** `dailyMilkKg` uses `woodLactationYieldLbPerDay` with `calibratedPeakYieldKg()` (`src/farmbench/engine/dairy-operations.ts:53-65`), and `lactationCurveFraction` is the legacy 305-day curve (`:42-50`). The night pass now drives dry-off from the calibrated helper: `dairyDryOffDue` (`src/farmbench/engine/calibrated-livestock.ts:228-235`, day 245 for a 60-day dry period) is called at `src/farmbench/engine/livestock-tick.ts:665,667,1055`. A priced `dry_off` action exposes `dryOffEconomics` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:137`; economics at `dairy-operations.ts:634-658`). This closes v3's M6 on the live tick path.

**Broken / missing.** Two legacy callers still use `shouldDryOff(day)` with the 0-day default (305-day cutoff): `src/farmbench/engine/livestock-breeding.ts:239` and `src/farmbench/engine/observe-alerts.ts:888`. So the breeding view and the dry-off alert can disagree with the tick by 60 days. A seed-1 adult dairy purchase plus `end_phase` now succeeds (birth-year fix in `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852`), so a managed lactation is reachable; a full 305-day lactation trajectory was **source-verified, runtime not re-probed** in v4.

**Exact fixes.** Replace the two legacy `shouldDryOff` call sites with `dairyDryOffDue(lactationDay)` (residual M6) and add a day-244/dry, day-245/dry-off regression.
