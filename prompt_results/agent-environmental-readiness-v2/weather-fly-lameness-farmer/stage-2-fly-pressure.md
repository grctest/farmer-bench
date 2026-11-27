# Stage 2 — Fly pressure

**Question:** do hot months drive fly-strike penalties, and are they live?

**Design intent:** `lat.md/livestock-systems.md:45` pins `FLY_SEASON_MIN_TEMP_C = 27`; `lat.md/livestock-systems.md:41` cites `shearReliefActive` as heat relief.

**Source-verified mechanics:**
- `src/farmbench/engine/livestock-husbandry.ts:758-764` — `isFlySeason(tMaxC)` and `flyWindowId(yearIndex, tMaxC)` (`FLY-<year>-summer|off`).
- `src/farmbench/engine/livestock-husbandry.ts:801-821` — inside `programmePenalties`: when `flySeason` and the recorded `flyWindowId` differs from the current one and no fresh control (`FLY_WINDOW_DAYS = 90`, `:752`), strike penalty is `0.4` (unshorn sheep), `0.15` (shorn sheep), `0.2` (other species); mortality `0.001` unshorn sheep / `0.0004` other.
- `src/farmbench/engine/livestock-husbandry.ts:416-443` — when there is **no** `parasiteProgramme` and `sheepFlySeason` is true, an explicit worst-case call applies those bands to sheep and emits the enabling hint `manage_livestock action=fly_control`.
- `src/farmbench/engine/livestock-tick.ts:722,743-744` — `dHealth = night ? discipline.healthPenalty : 0`, `dMortality = night ? discipline.mortalityRate / 4 : 0`; both feed `finalizeHerdTick` and `settleMortality`.

**Assessment:** Live and consequential *for sheep*; for cattle the penalty requires the `parasiteProgramme` seam (which `dip_footbath` also creates — see F1 in findings). The strike bands are real health/mortality terms, not notices.

**Broken / missing (MEDIUM):** the `else if (sheepFlySeason)` branch at `:416` is species-gated, so a beef/dairy herd in fly season with no programme takes zero fly penalty, contradicting the "hazards are never opt-in" doc claim at `lat.md/livestock-systems.md:45`.

**Fix:** widen the unmanaged worst-case branch to all ruminants, with `strike` selected by species and `shornSheep` only affecting sheep.
