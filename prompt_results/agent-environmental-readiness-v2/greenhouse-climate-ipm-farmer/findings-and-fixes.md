# Findings and fixes — greenhouse climate IPM

Verdict **READY-WITH-GAPS**: the protected-cultivation seam is live end to end, but energy can go unpaid and IPM is coarse.

## F1 [Medium] Night climate energy fails open when cash is short

- **Where:** `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergy` (returns state unchanged when `cashCents < energyCents`).
- **Why:** the humidity/heat advance still happens, so a cashless farm gets free climate control; the prompt notes it.
- **Fix:** accrue the unpaid energy to `accounts_payable` (or skip the advance).
- **Evidence:** source-verified.

## F2 [Medium] No paired climate/IPM lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the value of venting vs. heating and of a beneficial release is unmeasured; the prompt notes no paired lens.
- **Fix:** add `greenhouse_vent`/`greenhouse_closed` and `greenhouse_release`/`no_release` pairs with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F3 [Medium] Degree-hours never reset

- **Where:** `advanceGreenhouseNight` (`degreeHours: climate.degreeHours + max(0, inside - 10)`).
- **Why:** once past the 600 scale the settlement pressure is permanently saturated, so later heat has no marginal effect.
- **Fix:** reset at the crop-year boundary or decay daily.
- **Evidence:** source-verified.

## F4 [Low] Sticky count is capped and untyped

- **Where:** `MAX_STICKY_COUNT` (40), `STICKY_PEST_ALERT_THRESHOLD` (20).
- **Fix:** publish pressure as count/threshold and record the pest guild.
- **Evidence:** source-verified.

## F5 [Low] Heat carry is heat-mode only

- **Where:** `greenhouseSettlementDiseaseFactor` (`heatingLoad` only when mode is `heat`).
- **Fix:** include solar gain for closed/vent modes.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `enableGreenhouseClimate`/`setGreenhouseClimate` mutate the seam with validated modes.
- **source-verified** the Night pass charges `CLIMATE_ENERGY_CENTS` × weather factor and posts utilities/cash.
- **source-verified** outside humidity is blended by mode and can drift past the 78% mould threshold.
- **source-verified** beneficial releases persist 28 days and reduce disease pressure; a high sticky count raises an alert.
- **source-verified** degree-hours add bounded settlement disease pressure.
