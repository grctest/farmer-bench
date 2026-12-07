# Verification — biologicals

## Fixed evidence setup

- Seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour: **not re-probed**.

## Verified (source-verified)

- Both profiles exist with the stated uptake factors and persistence (120 d, 60 d) and matching catalog prices/units.
- The apply handler persists dated records and posts one ledger entry; window, cap, idempotency and cash gates are enforced.
- Uptake is consumed by the live agronomy quality product.
- A prepaid `seed_treatment` record is written at planting without a second charge.
- Expiry/over-application alerts reach observation; invariants validate the records.

## Not verified

- Inventory-consuming application (path absent).
- Economic payback and second-season persistence at runtime.
- Persistence round-trip of `durationDays` through every save format.

## Queries / reads used

- `grep "apply_soil_amendment|applySoilAmendment|order_input|purchase_input"`
- `grep "amendmentUptakeFactor|amendmentWaterFactor|amendmentNitrogenCredit|amendmentAlerts"`
- Reads: `engine/soil-amendments.ts`, `tools/registry/soil-amendments.ts`, `engine/input-market.ts:560-1100`, `catalog/data/products/soil_amendment.json`, `engine/crop-nutrients.ts:30-59`, `engine/agronomy.ts:1352-1376,1740-2010`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt notes (treated-seed double charge, stacking bound) cross-checked; double charge is not present in the prepaid path, stacking is bounded at 1.2.
