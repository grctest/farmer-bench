# Findings and fixes - cow farmer

Prior-audit notes are historical leads; each item was re-checked against current source this session.

## COW-01 - No fixed-seed dairy- or beef-only margin (High)

- **Evidence class:** committed-artifact (absence), historical lead confirmed.
- **Where:** no cattle-only driver in `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS`; only `docs/reference/scripted-year-baseline.json` exists and it is mixed and unprofitable on seeds 1-3.
- **Fix:** add a dairy-only and a beef only lifecycle driver with committed paired evidence and provisional bands.
- **Positive regression:** 365-day dairy-only run reaches terminal state with invariants holding and a published `provisional-interim` band.
- **Negative regression:** no-op run keeps its frozen golden hash; band check raises on a non-finite opening NAV.

## COW-02 - Dry-off alert fires at day 305 while dry-off is applied at day 245 (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-alerts.ts:1869` calls `shouldDryOff(herd.lactationDay)` with the default `dryPeriodDays = 0` (`src/farmbench/engine/dairy-operations.ts:1109-1113`, fires at 305); the live tick stops milking at `dairyDryOffDue` = `lactationDays - dryPeriodDays` = 245 (`src/farmbench/engine/calibrated-livestock.ts:314-325`, consumed at `livestock-tick-helpers.ts:514` and `livestock-tick.ts:1072`).
- **Why:** the agent is warned 60 days after the milk has already stopped, so the alert cannot drive the decision it describes.
- **Fix:** call `shouldDryOff(herd.lactationDay, CALIBRATED_DAIRY.dryPeriodDays)` in `observe-alerts.ts` (or use `dairyDryOffDue`), so alert and settlement share one predicate.
- **Positive regression:** on day 245 the observation contains the dry-off alert and the tick stops collecting in the same day.
- **Negative regression:** on day 200 no dry-off alert is emitted and collection proceeds.

## COW-03 - Milk settles at the catalog anchor, not the calibrated Class III base (Medium)

- **Evidence class:** source-verified (catalog price), committed-artifact (calibration role).
- **Where:** `src/farmbench/catalog/data/products/livestock.json` milk `base_price.amount_cents = 42` ("$19/cwt anchor ~42c/lb"); `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` and `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY` only form multipliers.
- **Why:** the calibrated dairy economics are not the settlement price authority; a component/SCC premium can only scale the catalog anchor, so the calibration's absolute level is never tested by cash.
- **Fix:** derive the milk lot base price from `CALIBRATED_DAIRY` Class III base (catalog-backed) and keep the 42 c/lb as fallback when the calibration is unavailable.
- **Positive regression:** with a high-butterfat, low-SCC lot, settled cents per lb exceed the catalog anchor by the calibrated premium.
- **Negative regression:** a rejected/dumped lot still pays zero and the catalog fallback reproduces today's price when calibration is absent.

## COW-04 - Synthetic-NMP threshold enforcement is disabled (Medium)

- **Evidence class:** committed-artifact.
- **Where:** `src/farmbench/engine/manure-management.ts#syntheticNmpThresholdEnforcementStatus` returns `'disabled'`; disclosed via tool output.
- **Why:** a large-AU operation using synthetic N is not held to the nutrient-plan threshold, a compliance gap.
- **Fix:** enable the threshold once the plan requirement is decided, or publish a dated decision record; keep the disclosure either way.
- **Positive regression:** a farm over the AU threshold with synthetic N but no MMP receives the plan-required finding.
- **Negative regression:** below-threshold farms unchanged.

## Not confirmed / not re-reported

- COW-03 discovery (`manage_dairy action=get_dairy_status`), COW-04 disclosure and `manureReadinessObservation` are resolved per the prompt and were not re-reported as open.
- `headWeightedTankTempC` and `thiConceptionPenalty` exist as named in the notes.
