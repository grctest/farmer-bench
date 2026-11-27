# Stage 5 — Honey flow

**Question:** does `apiaryBloomActive` plus the bloom bonus translate into measurable daily honey gain?

**Source-verified chain:**
- `src/farmbench/engine/bees.ts:1061-1081` — `bloomBonusForField({cropId, hasStand, stage, cutOrdinal, clockOrdinal})` → `bonus.nectarMultiplier`; `bloomMultiplier = bonus.nectarMultiplier × (apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR = 0.55)`.
- `:1103-1113` — `nectarFlow = (rules.daily_nectar_flow_kg × placementFactor × bloomMultiplier × (1-sitingHazard))/4 × water.nectarFactor`; only inside `nectar_season_start_day..end_day` and for queenright, non-rented colonies.
- `:1090-1098` — `forageIndex` gates the realized gain multiplicatively through `updateColony` (`:325-348`).
- `:1296-1297` — the pass reports `bloomActive: apiaryBloomActive(day)`.

**Assessment:** Fully live and measurable: an anthesis crop gives `1.25×` bonus, an active wildflower window gives `1.0`, a gap gives `0.55`, and a recent cut gives `0.3` — a 4.2× spread between best and blackout baseline before weather. No runtime probe run, so no kg total is claimed.

**Fix:** none for the mechanic; F1/F2 address reachability/observation.
