# Stage 2 — Siting score (hive-siting hazards)

**Intent.** Are `SITING_STOCK_HAZARD` and `SITING_SPRAYER_ROUTE` penalties real and visible?

**Source-verified.** `apiary-quality.ts#assessHiveSiting:675` returns for `stock_route` `{code:'SITING_STOCK_HAZARD', colonyHealthPerDay:1.5, herdHealthPerDay:1, hazardFactor:0.25, driftExposureFactor:0}` (`:683-692`), for `spray_adjacent` `{code:'SITING_SPRAYER_ROUTE', colonyHealthPerDay:0.375, hazardFactor:0.15*proximity, driftExposureFactor:proximity}` (`:705-714`), and `SITING_OK` otherwise. `SITING_STOCK_HAZARD`/`SITING_SPRAYER_ROUTE` are declared codes at `:631-633`. `assess_hive_siting` tool (`registry/quotes.ts:1099`) calls the same pure function, so prospective and live scores cannot diverge.

**Runtime probe:** stock 0.25 hazard / 1.5 health; sprayer at 1 km → hazard 0.12, drift 0.8; yard → all zero.

**Verdict:** penalties are computed, calibrated and publicly queryable. No finding at this stage.
