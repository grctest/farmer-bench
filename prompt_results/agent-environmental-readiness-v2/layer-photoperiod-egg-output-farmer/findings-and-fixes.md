# Findings and fixes — layer photoperiod egg output

Verdict **READY-WITH-GAPS**: light drives the egg lot and molt suppresses it; the light lever is free and the evidence is missing.

## F1 [Medium] Lighting is free

- **Where:** `manage_poultry action=light` (`src/farmbench/tools/registry/poultry.ts`).
- **Why:** photoperiod drives output but costs nothing, so the optimal action is always "raise to 14 h" and there is no energy trade-off; the prompt notes it.
- **Fix:** charge electricity per light-hour and add a welfare cost above a high band.
- **Evidence:** source-verified.

## F2 [Medium] Status omits the lay multiplier and its age factor
- **Where:** `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
- **Why:** `layerLayMultiplier` includes `layerAgeFactor`, which the readout never shows; the agent cannot see why output is low.
- **Fix:** publish the multiplier and its factors.
- **Evidence:** source-verified.

## F3 [Medium] No paired lighting/molt lens
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `layer_long_day`/`layer_short_day` (and a molt pair) with a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] Molt is a binary phase gate
- **Where:** `layerLayMultiplier` (`phase !== 'laying' → 0`).
- **Fix:** use a persistency curve shared with `layerProductionFactor`.
- **Evidence:** source-verified.

## F5 [Low] Flat egg price
- **Where:** `EGG_CENTS_PER_DOZEN` (`src/farmbench/engine/automation-effects.ts`).
- **Fix:** price by grade and cold-chain age.
- **Evidence:** source-verified symbol; the flat use is per lat.md `livestock#Poultry lifecycle and hatchery`.

## Verified working

- **source-verified** the light action writes a bounded persisted photoperiod (8-18 h).
- **source-verified** `layerLayMultiplier` derives output from light, shell quality and age, and returns zero when not laying.
- **source-verified** the nightly programme accrues the egg lot once, and collection never mints units.
- **source-verified** egg cold-chain degradation and floor-egg seams are priced.
