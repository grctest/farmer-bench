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

## Enhancement pass

Same fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days); runtime **not re-probed**.

### Re-verified against current source

- `BI-01` (invalidated): `consumeAmendmentInventory` (`soil-amendments.ts:113-155`) runs from `applySoilAmendment` and its value is accepted when `valueCents > 0` (`:279-289`); a delivered `acre` lot (`input-market.ts:914`, `:1097-1112`) that covers the field is consumed, so the claimed always-cash double charge does not reproduce. Residual partial-lot defect: NEW-01 (`soil-amendments.ts:154`, `:279-300`).
- `BI-02` (confirmed): both profile price literals are dead; catalog price is the charge (`soil-amendments.ts:50`, `:59`, `:91-100`, `:239-245`).
- `BI-03` (confirmed): 120/60-day durations unchanged; uptake is a flat multiplier while active (`:54`, `:63`, `:478-491`).
- `BI-04` (confirmed): prepaid and paid records dedupe only on the same clock stamp (`:450-459`, `:253-262`), so different-day records stack up to the penalty threshold (`:218`, `:263-275`).
- `BI-05` (confirmed, scope extended): status omits inventory/window/remaining days and returns unfiltered records (`registry/soil-amendments.ts:63-73`); alerts both name `apply_soil_amendment` (`soil-amendments.ts:415`, `:424`).
- New: `recordPrepaidAmendment` has no cap guard (`soil-amendments.ts:439-475`) while the invariant throws above 6 records (`invariants-extra.ts:469-472`), reachable from planting (`crop-completion.ts:1249-1255`) → NEW-02.

### Could not be verified

- Economic payback and second-season persistence at runtime; save/load round-trip of `durationDays`; dispatcher success for any path.

### Queries / reads used in this pass

- Grep: `costCentsPerAcre`, `amendmentWaterFactor|amendmentUptakeFactor|amendmentNitrogenCredit`, `recordPrepaidAmendment`.
- Reads: `engine/soil-amendments.ts` (full), `tools/registry/soil-amendments.ts` (full), `engine/crop-nutrients.ts:30-69`, `engine/agronomy.ts:1330-1389,1990-2019`, `engine/crop-completion.ts:1235-1275`, `engine/state/invariants-extra.ts:455-504`, `catalog/data/products/soil_amendment.json`, `engine/input-market.ts:560-679,1030-1112`.

### Evidence-class summary after the pass

- source-verified: README verdict claims, all findings, NEW-01, NEW-02, stage-2 correction.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt notes only.
