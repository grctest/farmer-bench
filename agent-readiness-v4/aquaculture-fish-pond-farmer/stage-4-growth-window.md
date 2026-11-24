# Stage 4 — Growth window (v4)

**Works.** `advanceAquacultureNight` (`src/farmbench/engine/animal-enterprises.ts:265-359`) advances growth, health, survival and water records with seeded weather, emits season/care/health/harvest notices, and is additive for pond-free farms. It is wired as a canonical tick system (`src/farmbench/engine/systems.ts:116`, `tick.ts:34`), so a 365-day horizon is covered without agent intervention. **Fixed since v3 (N7 half):** `careForFishPond` now posts `POND_CARE_COST_CENTS = 500` (`:37,621,637`), so care is no longer free.

**Still-open.** No water/power gate (`:45,341` are write-only), health survivability floors at 30/40, and the season chain is not in `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts:416-422`, N8). The separate `advance_aquaculture_night` tool is an uncallable phase-`N` duplicate (N4; probe: registered). Source-verified, runtime not re-probed.
