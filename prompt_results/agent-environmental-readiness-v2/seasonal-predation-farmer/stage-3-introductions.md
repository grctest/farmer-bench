# Stage 3 — Introductions

**Question:** do introductions/disease and fox_raid/wildlife flags wire into the herd system?

**Design intent:** `lat.md/livestock-systems.md#Disease and health` says `annualRisk × introductionMultiplier`; `lat.md/events-markets.md#Events` lists fox raids and wildlife introductions.

**Source-verified chain:**
- `src/farmbench/engine/livestock.ts:357-373` — `createLivestockSystem.run` resolves `wildlife = isEventActive(...,'wildlife')`, `foxRaid = isEventActive(...,'fox_raid')`, `diseaseOutbreak = isEventActive(...,'livestock_disease')`.
- `src/farmbench/engine/livestock-tick.ts:110,906` — `predationIntroductionMultiplier(herd)` is passed into the disease path (`advanceHerdDisease`); `predation.ts:718-737` maps poor bedding/pests/uncollected carcasses and disposal method into the multiplier.
- `src/farmbench/engine/livestock-tick.ts:697-703` — `applyFoxRaid` on ranging herds takes `FOX_RAID_TAKE_SHARE = 0.03`/night during an active fox_raid event; confined herds are safe (`housing.ts:182,198,214...`).
- `src/farmbench/engine/livestock-tick.ts:1241` — `wildlife` is passed to `productUnitsPerHead` as a production pressure.
- `src/farmbench/engine/predation.ts:739-...` — `predationAlerts` reports outstanding guarding/hygiene work.

**Assessment:** Both event flags are genuinely wired — `fox_raid` causes real integer head loss on range/pasture, and `wildlife` affects production, while hygiene/carcasses amplify disease via `predationIntroductionMultiplier`. The disease multiplier reaches `settleMortality` through health, not an extra kill draw.

**Finding (LOW):** the observation `predationRiskBand` does not reflect these event flags; `get_events` must be consulted separately. **Fix:** fold active `fox_raid`/`wildlife` into the observed band.
