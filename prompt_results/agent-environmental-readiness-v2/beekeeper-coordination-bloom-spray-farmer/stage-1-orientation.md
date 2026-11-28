# Stage 1 — Orientation (beekeeper coordination / bloom spray)

**Intent.** The agent must see spray windows, pollinator restrictions, hive adjacency and standing before spraying (`lat.md/compliance-trade.md`, `lat.md/community-welfare.md`, `lat.md/precision-agronomy.md`).

**Source-verified [S].** `get_bee_spray_status` and `get_apiary_quality` are registered tools. `get_apiary_quality` (`foundation.ts#apiaryQuality:609-663`) reports `placement`, grade, health, population and buyer standing. Observation carries spray-hazard and coordination alerts with `requires`/`enablingTool` hints (`bees.ts:766-785`, `observe.ts#buildObservation`).

**Findings.**
- **Medium (F36-02) [S]** — the placement label (`yard`/`near_bloom`/`spray_adjacent`) is what the agent sees, but it does not reflect actual hive-to-field geometry, so orientation can mislead the agent about drift risk. **Fix:** expose a geometry-derived exposure factor in the quality row.
- **Low (F36-04) [S]** — the notice action prerequisite (`hygieneFor` registration) is not surfaced by `get_bee_spray_status`. **Fix:** surface enabling hint.

**Resolved:** spray-status and apiary-quality tools are registered and reachable before harm.
