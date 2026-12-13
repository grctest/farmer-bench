# water_right_acquisition findings and fixes

All findings **source-verified**; no runtime probe.

## WRA-01 (Medium) - Right expiry and acres are not observable before they bite

- **Where:** `src/farmbench/tools/registry/water.ts` rights projection (224-230) publishes only `rightId`/`remainingLitres`; `#buy_water_right` response (477-511) omits `expiresYearIndex`; `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` (2118-2188) omits acres/expiry; no water-right expiry alert exists in `src/farmbench/engine/observe-alerts.ts`.
- **Why:** the right is dated state (`expiresYearIndex`), but the agent cannot see the date in any status readout or alert; it learns only when an irrigation fails after expiry (`ensureFieldWater` 202-207, `applyIrrigateCompletion` 1715-1741). That is hidden state and a real deadline the agent cannot plan around.
- **Fix:** publish `acres`, `annualLimitMl`, `expiresYearIndex` and `priorityYear` in the rights projection and the purchase response, and add an expiry notice to the deadline list (like the lease notice entry at `observe-alerts.ts:705-725`).
- **Positive regression:** `get_water_status` before expiry shows the expiry year and a near-term deadline alert fires when it is within the horizon.
- **Negative regression:** an unexpired right irrigates exactly as today, and after expiry the existing notice still names `buy_water_right`.

## WRA-02 (Medium) - Re-purchase replaces the active right and resets annual usage

- **Where:** `src/farmbench/engine/water-rights.ts#acquireWaterRight` (240-276) filters out the same-id right and well and writes fresh records with `usedMl: 0`; `src/farmbench/tools/registry/water.ts#buy_water_right` (322-512) has no active-right guard and no replacement disclosure.
- **Why:** the 25/80 ML annual limit is effectively purchasable again mid-year for the right's price, and a source switch silently replaces capacity and tariff. Nothing in the response says a prior right existed or what usage it had.
- **Fix:** refuse a purchase while an unexpired right is active (or carry `usedMl` forward and return `replacedRightId`/`priorUsedMl`); disclose any capacity/tariff change.
- **Positive regression:** a second purchase in the same year either is refused or reports the carried usage.
- **Negative regression:** the first purchase and a purchase after expiry behave as today.

## WRA-03 (Medium) - Surface drought cutoff is not applied at feasibility or settlement

- **Where:** `src/farmbench/engine/water-rights.ts#wellCapacityMm` (286-301) applies `1 − 0.25·severity` to every right; `#checkIrrigationFeasibility` (735-760) and `#applyIrrigateCompletion` (1747-1758) consume it; `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` (70-90) is used only for selection/purchase.
- **Why:** for a held surface right the catalog declares zero availability above severity 0.475, but the delivered capacity stays at 75% at severity 1. The right's defining constraint is not enforced where water is actually allocated.
- **Fix:** apply the source-type availability factor in feasibility and settlement (persist source type/availability on the right).
- **Positive regression:** at severity 1 a surface right delivers nothing, matching `get_water_status`, while a well right is cut 25%.
- **Negative regression:** severity 0 delivers full capacity for both.

## WRA-04 (Low) - Implicit free well bypasses acquisition

- **Where:** `water-rights.ts#ensureFieldWater` (180-216), `#defaultRight` (142-154), `#defaultWell` (157-166).
- **Why:** feature parcels get a 25 ML / 3,000 LPM right without a purchase, so acquisition is optional and the catalog sources are never the default.
- **Fix:** seed the implicit right from the parcel's catalog source or require a purchase.
- **Positive regression:** the opening right matches the parcel's catalog source.
- **Negative regression:** a featureless parcel still needs a purchased right.

## WRA-05 (Low) - Documentation drift on advisory-reader status

- **Where:** prompt notes vs `src/farmbench/tools/registry/observability.ts` (637), `src/farmbench/engine/water-operations.ts` (456); `src/farmbench/engine/yield.ts#waterStressFactor`.
- **Why:** `fieldWaterBudgetView` and `frostGuardActiveOn` are live; only `waterStressFactor` is advisory.
- **Fix:** correct the docs.
- **Positive regression:** the doc matches grep.
- **Negative regression:** no code change.
