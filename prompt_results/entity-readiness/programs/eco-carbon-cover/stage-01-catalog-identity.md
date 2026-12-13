# Stage 1 - Catalog identity (`eco-carbon-cover`)

Whether the program's catalog terms load and whether eligibility accepts only the covered practice and rejects a caller label. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Catalog row | `eco-carbon-cover`: kind `carbon`, practice `cover_crop`, crops corn/soybean/winter wheat, contract 5y, permanence 10y, fee 350c/acre, price 1,800c/tCO2e | `src/farmbench/catalog/data/ecosystem-markets/programs.json` | committed-artifact |
| Catalog loader | validates schema and rejects duplicate ids | `src/farmbench/catalog/ecosystem-markets.ts#parseEcosystemMarketCatalog` (`:28-55`) | source-verified |
| Catalog reachable by tools | `context.catalog.ecosystemMarkets.programs` | `src/farmbench/tools/registry/advanced-systems.ts:1929-1931`; `registry/programs.ts:1528` | source-verified |
| Practice/crop gate | `program.practice === practice` and `eligible_crop_ids` includes the crop | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`) | source-verified |
| Required evidence actions per practice | `cover_crop: ['plant']` | `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` (`:20-24`) | source-verified |
| Caller-label rejection | an ineligible practice throws in `ecosystemEnrollmentRecord`, mapped to `VALIDATION_ERROR` | `ecosystem-markets.ts:152-159`; `advanced-systems.ts:1961-1985` | source-verified |
| Program enumeration | no tool lists ecosystem programs or their terms | `advanced-systems.ts#get_ecosystem_markets` (`:284-312`) lists records only | source-verified |
| Credit rate per kind | carbon 0.35 per acre-year | `ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`:40-47`) | source-verified |
| Credit price source | catalog `credit_price_cents` only | `ecosystem-markets.ts#ecosystemCreditPaymentCents` (`:762-770`) | source-verified |

## Trace

The catalog row loads through the typed loader and reaches every ecosystem
handler through the invocation context. `ecosystemPracticeEligible` is the
identity gate: for `eco-carbon-cover` the practice must be `cover_crop` and the
crop one of corn, soybean or winter wheat. A caller passing another practice is
rejected at enrollment with `VALIDATION_ERROR` because
`ecosystemEnrollmentRecord` throws before any state changes.

The identity is not discoverable: no read tool returns the program list or its
terms. `get_ecosystem_markets` returns only records and NAV, and the action
tools expect the exact id `eco-carbon-cover`. An agent must know the id from
outside the tool surface (handbook text or prior knowledge). That is hidden
state on the Reachable gate (EC-05).

The credit rate is a code table keyed by kind, while the credit price, fee,
term and permanence are catalog data - two authorities for the economics, both
state-derived at call time.

## Gate classification

- **Exposed: pass** - the action tools are registered with closed schemas.
- **Reachable: partial** - program id and terms are not enumerated.
- **Effective: pass** - practice/crop gate rejects caller labels.
