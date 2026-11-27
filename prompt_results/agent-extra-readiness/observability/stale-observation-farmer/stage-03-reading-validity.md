# Stage 3 — Reading validity

**Claim under test:** confirm an imagery order's `validUntilDay` is derived from its ordered date and revisit band.

**Source-verified.** `src/farmbench/engine/imagery.ts#orderImagery` (lines 140–209) computes `validUntilDay: Math.min(365, clock.day + profile.revisitDays)` (line 194) and `validUntilYearIndex: clock.yearIndex` (line 195), with `revisitDays` from `IMAGERY_PRODUCTS` (satellite NDVI 14, drone thermal/RGB 7; lines 22–44). `#imageryExpiry` (lines 85–90) builds the `InfoDate` from those fields, `#imageryDaysToExpiry` (lines 102–107) uses `compareInfoDates`, and `#imageryFresh` (lines 93–99) uses `infoNotExpired`. Noise is applied to the three indices at lines 169–185 and `confidence` is published at lines 186–187.

**Runtime-probed.** `seed:'1'`, day 8, synthetic order ordered day 1 with `validUntilDay = 10` (satellite 14-day band clamped for the probe): `daysToExpiry 2`, `fresh true`; `validUntilDay = 7`: `daysToExpiry -1`, `fresh false`. The derivation and freshness check agree.

**Caveat.** The `Math.min(365, …)` clamp means an order placed on day 360 with a 14-day revisit gets only 5 days of validity, still in the same year. F3 (Low).

**Verdict:** PASS with a late-year clamp caveat.
