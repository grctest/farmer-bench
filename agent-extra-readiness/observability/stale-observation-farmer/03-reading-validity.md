# Stage 3 — Reading validity

## Question

Is an imagery order's `validUntilDay` derived from its ordered date and revisit band, and is that derivation correct across a 365-day year?

## Intended contract (docs)

`lat.md/crops.md#Precision imagery and decision support:69-73` says `IMAGERY_PRODUCTS` publishes products with cost, revisit, cloud risk and noise bands, and that `orderImagery` draws estimates on the dedicated `imagery` stream. Freshness-aware readings should carry a valid window tied to the product's revisit band.

## What works

- `--seed 1` probe ordered `satellite_ndvi` on `orderedDay: 1` with `validUntilDay: 15`; `IMAGERY_PRODUCTS.satellite_ndvi.revisitDays = 14`, so `expectedValidUntil = min(365, 1+14) = 15 = actualValidUntil`. The band is correctly derived for the normal (non-boundary) case.
- The order stores hidden-truth-derived only bounded noisy values (`vigour: 0.03`, `moisture: 1`, `nitrogen: 0.529`) and a `confidence: 0.808`; no hidden truth is published, matching the doc claim.
- `MAX_IMAGERY_ORDERS = 12` and the cost/funds checks (`imagery.ts:115-121`) bound the seam.

## What is broken or missing for an AI agent

- **`validUntilDay` is a bare day-of-year clamped to 365, with no year component.** `imagery.ts:158` sets `validUntilDay: Math.min(365, clock.day + profile.revisitDays)`. Pure-function probe at the year boundary: an order placed on day 360 with a 14-day revisit gets `validUntilDay: 365` (clamped) although its true expiry is absolute day 374 (year 1, day 9); a synthetic state at day 365 produced `alertsAtDay365: 0` while `wouldExpireOnAbsoluteDay: 374`. Near year end the reading is treated as valid for up to five days longer than its revisit band.
- `applyImageryPrescription` adds a second, inconsistent rule: `order.orderedYearIndex !== clock.yearIndex` rejects any cross-year use (`imagery.ts:225-230`). So a reading ordered on day 360 is "not stale" by `imageryAlerts` in year 1, yet unappliable by the prescription tool; the two date checks disagree about what "valid" means.
- The agent sees `validUntilDay` as a number in `get_imagery_status` with no explanation that it is day-of-year-only and clamped, so a text-only agent cannot detect the boundary error.

## Fix

1. Replace `validUntilDay: number` with a dated expiry built by `addInfoDays(infoDate(clock.yearIndex, clock.day), profile.revisitDays)`, storing `expiresYearIndex`/`expiresDay` on the order; remove the `Math.min(365, …)` clamp.
2. Make both `imageryAlerts` and `applyImageryPrescription` consult that single expiry via `infoNotExpired` (stage 2), eliminating the cross-year disagreement.
3. Expose the absolute expiry coordinate in `get_imagery_status` and the observation alert.

## Evidence citations

`src/farmbench/engine/imagery.ts#IMAGERY_PRODUCTS:16-38`, `#ImageryOrder:61-71`, `#orderImagery:104-195` (line 158), `#applyImageryPrescription:225-230`; `src/farmbench/engine/info-state.ts#addInfoDays:167-176`; `--seed 1` probe fields `stage3.recordedOrder`, `stage3.expectedValidUntil`, `stage3.actualValidUntil`, `stage3.yearBoundary`.
