# Stage 7 — Determinism

Seeded noise is reproducible; replaying the same day cannot re-roll a hammer without relisting to a new day.

**Verified `[SV]`.** `auctionRealisedGrossCents` draws from `uniform(seed,'machinery.auction',day,rngPhaseCoordinate(yearIndex,'auction','machine',machineId),0)` (`engine/machinery.ts:1598-1604`), a stateless stream-addressed draw. Two fresh seed-1 sessions produced identical gross 980,900c and noise −0.0191 for `planter_8row` `[RP]`. A `not_sold` listing must be relisted and settled again; the listing id/tick changes but the day coordinate stays until the agent advances time, so same-day relists reuse the same hammer.

**Fix.** None for determinism; document the same-day hammer property in the relist result so agents know to advance a day for a new draw.
