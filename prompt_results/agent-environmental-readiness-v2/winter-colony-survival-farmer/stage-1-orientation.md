# Stage 1 — Orientation (winter colony survival)

**Intent.** Before winter the agent must see colony strength, feed stores, queen status and mite load (`lat.md/livestock.md#Apiary`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md`).

**Source-verified [S].** `get_apiary_quality` (`foundation.ts#apiaryQuality:609-663`) reports `healthPct`, `population`, `miteLevel`, `queenStatus`, `beeFeedTicksRemaining`, `honeyKg` and `winterRisk`. `get_bee_treatment_guard` is registered. Observation surfaces feed ETA alerts (`bees.ts:803-809`) and winter-risk views.

**Findings.**
- **Low (F37-04) [S]** — `syrupReserveKg`, `winterFeedDeficitKg` and `starvationTicks` are missing from the quality row even though `ApiaryObservation` has them. **Fix:** add three fields.
- **Medium (F37-03) [S]** — the first queen-failure checkpoint is day 1 (`bees.ts:951`), so a colony can be queenless before the first briefing the agent reads. **Fix:** move first checkpoint past orientation.

**Resolved:** colony strength, queen status, feed ETA and mites are exposed pre-winter — confirmed live.
