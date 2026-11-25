# Stage 7 — Profit

**Design intent.** `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth; `README.md:3-5` publishes the 365-day reference result and flags.

**What reaches cash.** Thermal stress is not a pure no-op: `thermalBandsForDay` (`livestock-ration.ts:799-810`) applies health penalties and small mortality on raw temperature bands, and the wind-chill overlay (`livestock-tick.ts:182-196`) adds a nightly health penalty and up to 0.01 mortality on cold-danger days; `adjustedHealthPct` (`livestock-tick.ts:284-304`) applies it and suppresses healing. These reduce product yield through `gainMultiplier`/`yieldMultiplier` and health, so an unprotected herd earns less on dangerous days.

**What breaks the profit proof.** (1) The effects are tiny relative to a year's revenue: seed 1 has no `tMaxC >= 35` or `tMinC <= -15` day, so only the wind-chill overlay acts, costing at most a few health points on 57 nights. (2) NAV uses fixed `herd.valueCents` (`scoring.ts:392-395`), so thermal mortality/condition never writes down terminal herd value. (3) No `thermal` driver exists in `lifecycle-drivers.ts` and no thermal lens in `lifecycle-drivers-environmental.ts:6-12`, so no published counterfactual proves early response pays. (4) Heat warnings are mostly false positives (34/37), so an agent acting on them spends shelter fees without benefit. (5) Reference profit seed 1 = −470,673 cents and the scripted driver is crop-and-layer only.

**Fix.** Align heat damage with THI; add a `thermal_warning` careful/control driver with a published NAV delta and profit floor; price health/condition into NAV; exercise shelter in the scenario driver.
