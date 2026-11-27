# Stage 1 — Orientation (beekeeper coordination)

**Intent.** See spray windows, pollinator restrictions, hive adjacency and standing before a bloom spray (`lat.md/compliance-trade.md#Application label checks`, `lat.md/community-welfare.md#Community standing`).

**Source-verified.** `get_apiary_quality` (`tools/registry/foundation.ts#apiaryQuality:563`, registered at `registry/foundation.ts:136,849`) reports colony health/population, placement and `winterRisk`; `get_bee_treatment_guard` is registered (`tools/livestock/bees.ts:23`). `get_bee_spray_status` is registered (`tools/registry/...` per input fallbacks) and `notifyPollinators` status is available through `manage_sprayer action:status` (`tools/registry/sprayer-hygiene.ts:28`). Standing is published via neighbour/community observations; `nearestSensitiveNeighbour` (`community.ts:612`) is used by the siting assessment in `bees.ts:979-987`. Work-window spray status (`SMOKE_RESTRICTED`/`LIGHTNING_WINDOW`) is in `observe.ts:1917-1921`.

**Finding (Medium).** `apiaryQuality` does not publish `sitingHazardFactor`, `driftExposureFactor` or beekeeper standing detail; those live only in `ApiaryObservation` (`observe.ts:948`). An agent using only `get_apiary_quality` cannot see whether its hives are on a sprayer route. **Fix:** add siting/drift fields to the quality row.

**Verdict:** enough read surface to orient, with a split-perception caveat; no blocker.
