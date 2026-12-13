# Stage 1 - Catalog identity (`eco-biodiversity`)

Whether the `eco-biodiversity` row loads with its practice, crops,
measurement, verification, term and unit, and whether a caller label can
substitute for it. Evidence setup: seed 42, ruleset `standard`, opening
scenario "standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Catalog row | `eco-biodiversity`: kind `biodiversity`, practice `habitat_strip`, crops corn/soybean/pumpkin/alfalfa, contract 5y, permanence 5y, fee 400c/acre, price 2,200c/habitat-acre-year, measurement `remote_sensing`, verification `third_party` | `src/farmbench/catalog/data/ecosystem-markets/programs.json` | committed-artifact |
| Loader | schema-validated, duplicate ids rejected | `src/farmbench/catalog/ecosystem-markets.ts#parseEcosystemMarketCatalog` (`:28-55`) | source-verified |
| Program resolution | record `programId` looked up in the catalog | `advanced-systems.ts:2078-2080`; `registry/programs.ts:1710` | source-verified |
| Practice/crop gate | practice equality plus eligible crop list | `ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`) | source-verified |
| Required evidence actions | `habitat_strip: ['plant', 'terminate']` | `catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` (`:20-24`) | source-verified |
| Credit rate | biodiversity 1 unit/acre-year | `ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`:40-47`) | source-verified |
| Credit unit | `habitat-acre-year` from the catalog, copied to the record | `ecosystem-markets.ts:178`, `:397` | source-verified |
| Caller price | none in any schema | `advanced-systems.ts:2060-2071`, `:2131-2138` | source-verified |
| Program enumeration | no read tool lists programs or terms | `advanced-systems.ts#get_ecosystem_markets` (`:284-312`) | source-verified |

## Trace

The row loads through the typed catalog loader and is resolved from a record's
`programId` in every handler. `ecosystemPracticeEligible` requires
`habitat_strip` and one of the four eligible crops; the record stores the
catalog unit `habitat-acre-year`. The price is always read from the resolved
program.

The identity is not discoverable through tools: `get_ecosystem_markets`
returns records only, so the exact id `eco-biodiversity` must be known from
outside the tool surface (EB-06).

## Gate classification

- **Exposed: pass** - action tools registered with closed schemas.
- **Reachable: partial** - id and terms not enumerable.
- **Effective: pass** - a caller label cannot substitute for the catalog row.
