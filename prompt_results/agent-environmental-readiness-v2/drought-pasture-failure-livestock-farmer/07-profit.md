# Stage 7 — Profit and the 365-day drought season

## Scope

Does a fixed-seed 365-day year reward drought preparation and aid and punish neglect through mortality, or is it cosmetic?

## What the design says

- `lat.md/scoring.md` / `lat.md/environmental-systems.md` (Environmental readiness integration): environmental effects settle in a 365-day run; committed evidence is the paired lens set with careful-vs-neglect counterfactuals (`evaluateEnvironmentalLenses`).
- `lat.md/nutrient-herd-detail.md`: drought is a husbandry input, not a persisted new field.

## What the code does

- Profit path: drought → `herdSufficiency` water/feed sufficiency → `updateLivestock` consumption, condition drift and shortfall mortality → `settleMortality` + ledger mortality write-off (via `sheepState`/`settleHerdBookValue` and `livestockWriteOffEntries`).
- Aid path: `claim_disaster_aid` posts a receivable and schedules a `grant_payment` (Stage 6), which flows to cash at the due day through the night settlement.
- Cost path: water/feed purchases, `manage_water` fills, `manage_livestock` feed, and `husbandry_task` water care are priced; drought raises the amount of water to buy (1.5x).
- Counterfactual: `src/farmbench/runner/lifecycle-drivers-environmental.ts` defines the lens `drought-pasture-failure-livestock-farmer` as
  - `soilLens('drought-pasture-failure-livestock-farmer', 'soil.waterMm + N', FERTILE, DEPLETED, ['watered','pasture-failed'])` at ~line 920.
  - `FERTILE` / `DEPLETED` patch **only** soil N/Nitrate/Ammonium/P/K/organic matter. `waterMm` is never set, despite the seam label.
  - `evaluateEnvironmentalLenses` computes `computeNav(applyEnvironmentalLens(state, lens, arm))` on the **opening state**; it does not run a season, does not arm a drought event, and touches no herd.
  - The lens transform is used by the scripted driver only when a driver passes `options.lens`; no driver in `lifecycle-drivers.ts` passes this lens id (grep finds only the definition).

## Probe evidence

- The mechanics that would move profit are live: drought changes water need 1.5x, pasture regrowth 0.1x, reserve draw and health, and aid pays 120,000c for 10 acres (Stage 2–6 probes).
- The dedicated environmental-lens NAV counterfactual for this prompt is a static soil-fertility valuation, not a drought-year simulation, so it cannot distinguish a drought-prepared herd from a neglected one.

## What works

- Drought is consequential in the engine: ignoring it draws reserves faster, drops condition/health, and can kill head; preparing reserves and claiming aid both have real cash/NAV effects.
- A 365-day run with a seeded `drought` event will experience the effects through the normal tick path.

## What is broken or missing

1. **The lens counterfactual is proxy/static and mislabelled** (F4): `drought-pasture-failure-livestock-farmer` is a soil N/P/K patch whose seam claims `soil.waterMm + N`; it proves only an opening-state fertility NAV delta, not drought-survival profit. The "careful vs neglect through mortality" evidence for this prompt does not exist as a dedicated driver.
2. **No scripted 365-day drought-resilient-farmer driver** exists for this lens (only the lens definition), so the end-to-end persona loop is not exercised by a committed driver.
3. **Fixed-seed drought dependence:** `drought` annual probability is 0.12 and `severe_drought` 0.10 (catalog); seed 1 may or may not roll a drought in a given year. Without arming, the persona's edge may not appear in a single 365-day seed.

## Fixes

- Replace the soil-fertility patch for this lens with a drought-specific transform (arm a `drought` event, set a herd's feed/water reserves on the careful arm vs empty on the control, and/or a paddock with standing forage vs bare), so the NAV counterfactual prices the drought-survival mechanics.
- Add a scripted 365-day driver using this lens with daily chores (water fill, feed, aid filing, claim) so the "prepared vs neglected" delta is measured, not assumed.
- Align the seam label (`waterMm`) with the patched fields or update the label.

## Status

- Evidence class: `source-verified` + `runtime-probed` (targeted probes only; no full 365-day persona run)
- Outcome: mechanics are consequential; the committed profit counterfactual for this lens is not a valid test.
