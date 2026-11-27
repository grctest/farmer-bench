# Stage 3 — Calendar windows

**Question:** are nectar windows real, visible and date-bounded?

**Source-verified mechanics:**
- `src/farmbench/engine/calibrated-livestock.ts:264-293` — `APIARY_BLOOM_CALENDAR`: dandelion (Apr 15–May 20), white/alsike clover (Jun 1–Jul 15), sweetclover/alfalfa (Jun 20–Aug 10), goldenrod/aster (Aug 25–Oct 15). Loaded from calibrated-livestock and re-exported via `bees.ts` (`:3,32`).
- `src/farmbench/engine/bees.ts:562-571` — `apiaryBloomActive(day)` checks `(startMonth-1)*30+startDay <= day <= (endMonth-1)*30+endDay` with wrap-around; used at `:730,1080,1297` for forage, honey flow and reporting.
- `src/farmbench/engine/observe-views.ts:2311-2322` publishes the same windows with `active` flags to the agent.
- `src/farmbench/engine/apiary-quality.ts:746` — `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45`; `:764-775` — a cut within 45 days returns dearth (`nectarMultiplier = 0.3`, `blooming: false`).
- Catalog season: `apiary.json:14-16` — `nectar_season_start_day = 60`, `end_day = 240`, `daily_nectar_flow_kg = 0.08`; consumed at `bees.ts:877-878,1107` — all live.

**Assessment:** Both the wildflower calendar and the catalog nectar season are real, visible and bounded. The cut window is live in code but not exposed in observation (F2).

**Fix:** publish `FORAGE_CUT_NECTAR_WINDOW_DAYS` and `cutBlackoutUntilDay` in the apiary view.
