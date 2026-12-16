# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- The boundary is deterministic and cheap to test: `infoNotExpired` is pure over two dates, `imageryDaysToExpiry` is pure, and `imageryAlerts` reads only state and the clock.
- A fixed-seed season can order imagery, advance days, and read the alert at days -1/0/1/2/3 relative to expiry, proving the warning window and the inclusive boundary.
- Sensor noise is observable through the info tool and the observation's precision label.

## What is broken or missing

- No committed test pins `infoNotExpired`'s inclusive boundary, the imagery warning window, or the 0.15 sensor floor. A future off-by-one would pass unnoticed because no artifact records it.
- The season reference does not exercise imagery at all.

## Fix

- Add unit tests: `infoNotExpired(expiry, expiry)` true and `(expiry, expiry+1)` false; `imageryAlerts` at days 2/0/-1; `sensorNoiseMultiplier` with all devices installed equals the 0.15 floor.
