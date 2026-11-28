# Stage 3 — Feed shortfall (winter colony survival)

**Intent.** Running out of feed should weaken/kill colonies (`lat.md/nutrient-herd-detail.md`).

**Source-verified [S].** `beeFeedTicksRemaining(reserveKg, dailyFeedKg)` (`operational-rule-helpers.ts:78`) feeds the ETA at `bees.ts:1320`. Day-365 settlement divides `calibratedRationKg` across winter phases (`:1241`), consumes honey then syrup and accumulates `winterFeedDeficitKg` (`:1242-1263`). `starvationTicks` debits health with grace/limits (`:1263-1321`) and starvation alerts fire (`:803-826`). `winterLossFraction` takes `feedDeficitKg` at loss (`:1383-1387`).

**Findings.**
- **Low (F37-04) [S]** — reserve/deficit/starvation quantities are absent from `get_apiary_quality`; the agent sees only an ETA. **Fix:** add `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks`.

**Resolved:** feed-tick countdown genuinely drives starvation loss — confirmed live; previously reported as fixed, no regression.
