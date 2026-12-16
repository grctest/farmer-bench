# Stage 3 - Reading validity

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- An imagery order stores its ordered date and a product revisit band from
  `IMAGERY_PRODUCTS` (`src/farmbench/engine/imagery.ts`; satellite 14 days,
  drone 7 days, `lat.md/crops.md#Precision imagery and decision support`), and
  validity is derived through the shared `infoNotExpired` algebra
  (imagery.ts:97, `imageryDaysToExpiry`).
- The order is bounded (only twelve orders are retained) and each order names a
  field, product and cost.
- `applyImageryPrescription` refuses a stale order with `PRECONDITION_FAILED`
  before charging, so validity genuinely gates action, not just display.

## What is broken or missing

- The expiry is derived where read rather than persisted as an explicit
  `validUntilDay` field; the prompt's suspected field name is an internal read,
  so external consumers must call the helper (no inconsistency, but no single
  stored stamp to inspect in state).
- Cloud risk and noise are stored per order but the validity read does not explain confidence decay over the revisit window.

## Fix

- Persist `validUntilYearIndex/Day` at order time (derived once) alongside the product band, and publish it in status.
