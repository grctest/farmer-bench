# Stage 1 - Catalog identity (`eco-water-quality`)

Whether the `eco-water-quality` row loads with its practice, crops,
measurement, verification, term and unit, and whether a caller label can
substitute for it. Evidence setup: seed 42, ruleset `standard`, opening
scenario "standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Catalog row | `eco-water-quality`: kind `water_quality`, practice `nutrient_management`, crops corn/soybean/winter wheat/oats, contract 3y, permanence 3y, fee 250c/acre, price 900c/lb-N-reduced, measurement `soil_test`, verification `registry` | `src/farmbench/catalog/data/ecosystem-markets/programs.json` | committed-artifact |
| Loader | schema-validated, duplicate ids rejected | `src/farmbench/catalog/ecosystem-markets.ts#parseEcosystemMarketCatalog` (`:28-55`) | source-verified |
| Program resolution | record `programId` looked up in the catalog at verify/settle/cancel | `advanced-systems.ts:2078-2080`, `:2154-2156`; `registry/programs.ts:1710` | source-verified |
| Practice/crop gate | practice equality plus eligible crop list | `ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`) |
| Required evidence actions | `nutrient_management: ['fertilize']` | `catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` (`:20-24`) | source-verified |
| Credit rate | water_quality 12 units/acre-year | `ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`:40-47`) | source-verified |
| Credit unit | `lb-N-reduced` from the catalog, copied to the record | `ecosystem-markets.ts:178`, `:397` | source-verified |
| Caller price | none in any schema | `advanced-systems.ts:2060-2071`, `:2131-2138` | source-verified |
| Program enumeration | no read tool lists programs or terms | `advanced-systems.ts#get_ecosystem_markets` (`:284-312`) | source-verified |
| Two authorities for economics | rate in code, price/fee/term in catalog | `ecosystem-markets.ts:40-47`; `programs.json` | source-verified |

## Trace

The row loads through the typed catalog loader and reaches every handler via
the invocation context. At enrollment `ecosystemPracticeEligible` requires the
practice to be exactly `nutrient_management` and the crop to be one of the four
listed crops; the record stores the catalog `credit_unit` (`lb-N-reduced`). The
credit price is read from the resolved program at payment time, never from the
caller.

No read tool exposes the row: an agent must already know the id
`eco-water-quality` to enroll. `get_ecosystem_markets` returns only records and
NAV figures. That is hidden state on the Reachable gate (EW-05).

## Gate classification

- **Exposed: pass** - action tools are registered with closed schemas.
- **Reachable: partial** - id and terms not enumerable.
- **Effective: pass** - a caller label cannot substitute for the catalog row.
