# Stage 5 — Rotation

The agent should shift grazing off paddocks whose water is locked. **That part works:** `checkRotation` genuinely refuses hard-frozen paddocks and is called by the housing and cover-grazing tool paths, so those paddocks are actually rested. What fails is the flip side: paddock water can never be heated, the documented drinkable-share helper is dead, and partial freeze is not priced into grazing.

## What works

- `checkRotation` (`src/farmbench/engine/grazing.ts:335-372`) checks fence, then `waterFreezeFraction(tMinC, paddock.waterHeated) >= 0.5`, then `restDays < PADDOCK_REST_DAYS_REQUIRED`, returning `GRAZING_ERRORS.WATER_FROZEN` or `PASTURE_REST_REQUIRED`. The freeze threshold is crossed at about −2.5 °C, so a hard freeze really blocks re-entry (`grazing.ts:356-363`). [[lat.md/livestock-systems#Housing and grazing]]
- The gate is wired: `checkRotation` is called in the housing move/rotation handlers (`src/farmbench/tools/registry/housing.ts:388,455,486`) and by companion-crop grazing (`src/farmbench/engine/intercropping.ts:262`), and those handlers call `grazePaddock` (`housing.ts:397,496`; `intercropping.ts:284`) only on success. A refused move leaves the herd where it was, so the locked paddock is rested rather than silently grazed.
- Rest is real: `restPaddockGrowth` / `restPaddock` (`src/farmbench/engine/grazing.ts:274-326`) advances rest days, recovers growth and decays parasites, and is used when a paddock is vacated (`src/farmbench/tools/registry/housing.ts:415`; `intercropping.ts:210`). [[lat.md/livestock-systems#Housing and grazing]]
- The winter switchover is genuine: outside the growing season, ruminants are moved to stored hay/silage rations and the inventory is debited into the reserve (`src/farmbench/engine/livestock-tick.ts:600-651`), so a rested frozen paddock does not silently feed the herd.

## What is broken or missing for an AI agent

- **F-04 — `paddockWaterShare` is dead code.** `paddockWaterShare` (`src/farmbench/engine/grazing.ts:375-383`) returns `1 - waterFreezeFraction(tMinC, waterHeated) * 0.9`, but a repo-wide caller trace finds no production or tool consumer. `grazePaddock` (`grazing.ts:209`) does not use it, so a partially frozen paddock (e.g., 35% frozen at −1 °C) passes `checkRotation` and is grazed at full drinkable value. The agent cannot compute or act on the partial share.
- **No way to heat paddock water.** `waterHeated` is initialized to `false` in every paddock created by the housing tool (`src/farmbench/tools/registry/housing.ts:54,85`) and only read elsewhere (`src/farmbench/engine/intercropping.ts:203`); no tool or state path writes `true`. The heater escape hatch named in `checkRotation`'s message (`grazing.ts:361`) is unreachable, so during a hard freeze *every* paddock is unconditionally blocked and the only surviving strategy is confinement.
- **Conflicting "confined = heated" assumption.** `winterRationForHousing` sets `heated = input.housing === 'confined'` (`grazing.ts:440`) and therefore reports zero frozen water for a confined herd, while the tick's `waterAvailability` uses only `herd.waterQuality.heated` (`livestock-tick.ts:711-713`). The same confined herd is "heated" for ration math and "unheated" for drinkable water.
- **Ice-breaking labor is uncalibrated.** `iceBreakingHoursPerDay` is computed as 1 for unheated freezing water (`grazing.ts:402,473`) but has no production consumer; no labor hours or ledger cost are posted, so the documented tradeoff (heater vs ice-breaking labor) is not modeled in settlement.

## How to fix

1. Add a priced `manage_housing` action (e.g. `action=heat_water, paddock_id`) that writes `waterHeated: true` with a ledger posting and a bounded expiry, so the agent can actually keep a paddock in rotation.
2. Call `paddockWaterShare` inside `grazePaddock` to scale intake/health by the usable share and surface it in `checkRotation`'s success data and `manage_housing status`, so partial freezes are consequential and visible.
3. Derive a single `effectiveHeated` helper used by both `winterRationForHousing` (`grazing.ts:440`) and the tick (`livestock-tick.ts:711-713`), and either wire `iceBreakingHoursPerDay` into the herd-work/labor charge or delete it.
4. Add a seeded test: on a −4 °C day, an unheated paddock is refused while a heated paddock is grazed with full share, and the heated paddock's rest days do not advance.

## Evidence

Source-verified: `grazing.ts:209,274-326,335-383,402,433-473`; `registry/housing.ts:54,85,388,397,415,455,486,496`; `intercropping.ts:203,210,262,284`; `livestock-tick.ts:600-651,711-713`. Runtime probe unavailable (environment EIO), see folder README.
