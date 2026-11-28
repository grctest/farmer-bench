# Stage 3 — Expiry check

`infoNotExpired` gates whether a record is still usable and is consulted before use. **Works.** [source-verified] [runtime-probed]

- `imageryFresh(order, current)` calls `infoNotExpired` on `imageryExpiry(order)` (`src/farmbench/engine/imagery.ts:86-100`); `applyImageryPrescription` checks `imageryFresh` **before** applying a prescription (`imagery.ts:268-281`).
- `activeSensors` and `activeSubscriptions` filter on `infoNotExpired` (`info-sensors.ts:144-158`, `info-subscriptions.ts:123-136`); `staleRead` uses the same authority for advice reads (`info-advice.ts:256`).
- Probe: inclusive boundary `infoNotExpired({0,5},{0,5}) = true` — an item expiring today is still current. [runtime-probed]

Verdict: expiry is consulted on the live decision path, not only after the fact.
