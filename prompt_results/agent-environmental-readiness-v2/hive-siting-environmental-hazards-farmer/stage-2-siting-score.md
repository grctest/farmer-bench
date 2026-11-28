# Stage 2 — Siting score (hive-siting hazards)

**Intent.** Stock-route and sprayer-route penalties should be real and visible (`lat.md/compliance-trade.md`, `lat.md/community-welfare.md`).

**Source-verified [S].** `apiary-quality.ts#assessHiveSiting:675-725` returns structured `HiveSitingAssessment`: `SITING_STOCK_HAZARD` (hazard 0.25, `colonyHealthPerDay 1.5`), `SITING_SPRAYER_ROUTE` (hazard 0.15×proximity, `driftExposureFactor=proximity`, `colonyHealthPerDay 0.375`), plus `SITING_OK`. Constants `SITING_STOCK_HAZARD`/`SITING_SPRAYER_ROUTE` are the code labels. `bees.ts:983-987,1152-1154` consumes the hazard in colony health and honey gain.

**Runtime probe [R].** stock → hazard 0.25, drift 0; spray near (0.5 km) → hazard 0.135, drift 0.9; spray far (5 km) → hazard 0.03, drift 0.2 — penalties are calibrated and graded for sprayer routes.

**Findings.**
- **Medium (F41-03) [S]/[R]** — stock hazard is flat (0.25), ignoring the computed proximity. **Fix:** apply proximity to stock too.

**Resolved:** stock and sprayer-route penalties are computed and calibrated — confirmed live.
