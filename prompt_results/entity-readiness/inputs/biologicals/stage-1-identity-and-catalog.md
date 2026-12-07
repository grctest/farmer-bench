# Stage 1 — Identity and catalog

Goal: both biological profiles are catalog-backed with derived price/units/provenance.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| `mycorrhizal_inoculant` profile (2,600¢, 1.12, 120 d) | `soil-amendments.ts:47-55` | source-verified |
| `seed_treatment` profile (1,500¢, 1.05, 60 d) | `soil-amendments.ts:56-64` | source-verified |
| Catalog rows | `catalog/data/products/soil_amendment.json:41-60` | source-verified |
| Validated price/unit schema | `catalog/products.ts:73-103` | source-verified |
| Charge uses catalog price | `soil-amendments.ts:91-100`, `:239-245` | source-verified |
| Profile prices unused by charge | `soil-amendments.ts:50`, `:59` | source-verified |

## Trace

`apply_soil_amendment` validates the id against `AMENDMENT_PROFILES` (`registry/soil-amendments.ts:31-33`) and charges `catalogAmendmentPriceCentsPerAcre`; the caller supplies no price. Both catalog rows are `unit: acre`.

## Assessment

Identity is complete and state-derived; the only defect is the duplicated (unused) profile price (**BI-02, Low**). Stage verdict: **fully functional**.
