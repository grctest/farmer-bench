# Stage 6 — Standing and yield (beekeeper coordination / bloom spray)

**Intent.** Standing should be docked and the bee-hazard yield factor passed live colonies (`lat.md/community-welfare.md`, `lat.md/precision-agronomy.md`).

**Source-verified [S].** `beekeeperFallout:913-930` docks standing and fee; `buyerStanding` in `foundation.ts#apiaryQuality:622-632` reflects residue/violations. `nearestSensitiveNeighbour` (`community.ts:612`) feeds siting proximity (`bees.ts:979-987`). `beeHazardYieldFactor` (`crop-quality.ts:1709`) multiplies disease factor in `crop-completion.ts:2101-2104`.

**Runtime probe [R].** `beeHazardYieldFactor({sprayedAtBloom:true, coloniesForaging:true}) = 0.88` — flat, with no dose gradient.

**Findings.**
- **Medium (F36-03) [S]/[R]** — `crop-completion.ts:2095-2104` reduces "live colonies" to a boolean (`state.apiary.some(...)`), so one hive and twenty hives yield the same 0.88 hazard factor. **Fix:** pass `effectiveHives` count/health and a graded factor.
- **Medium (F36-02) [S]** — standing hits only arise for adjacency-labeled hives, so careless spraying beside a `near_bloom` hive does not dock standing. **Fix:** geometry-based exposure.

**Resolved:** `beekeeperFallout` docks standing/fee and `nearestSensitiveNeighbour` is consulted — confirmed live.
