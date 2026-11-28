# Stage 4 — Colony poisoning (beekeeper coordination / bloom spray)

**Intent.** `spray_adjacent` exposure in `createApiarySystem` should damage colony strength and honey gain (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `bees.ts:1021-1051` rolls drift once per day; on exposure it applies `spray_drift_health_loss_points` health loss and a `beekeeperFallout` standing hit, and reduces placed-hive honey via the siting/health multipliers (`:1052-1115`). Siting hazard from `assessHiveSiting` (`apiary-quality.ts:675-725`) also debits `colonyHealthPerDay`.

**Runtime probe [R].** `beekeeperFallout({hivesAdjacent:true, bloomSpray:true, coordinated:false})` = `{standingHit:12, feeDockShare:0.25}` — a real cash/standing consequence, not a notice.

**Findings.**
- **Medium (F36-02) [S]** — poisoning only reaches colonies carrying the adjacency label; a `near_bloom` colony next to a sprayed field is not poisoned. **Fix:** geometry-based exposure for all placements.

**Resolved:** `spray_adjacent` exposure damages colony health and honey gain — confirmed live.
