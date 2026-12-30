# Stage 1 — Catalog identity

The `eco-biodiversity` row must be the live catalog authority for practice
`habitat_strip`, eligible crops, `remote_sensing` measurement, third-party
verification, a five-year contract/permanence term and the `habitat-acre-year`
credit unit; a caller label must not substitute for the row.

## Evidence matrix

| Item | Source symbol / location | Value / behaviour | Evidence class |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/ecosystem-markets/programs.json` (`id: "eco-biodiversity"`) | `kind: biodiversity`, `practice: habitat_strip`, `eligible_crop_ids: [corn, soybean, pumpkin, alfalfa]`, `contract_years: 5`, `measurement: remote_sensing`, `verification: third_party`, `permanence_years: 5`, `registry_fee_cents_per_acre: 400`, `credit_price_cents: 2200`, `credit_unit: "habitat-acre-year"` | source-verified |
| Catalog schema validation | `src/farmbench/catalog/schemas.ts#EcosystemProgramSchema` | validates practice/crop ids, measurement enum (`model/soil_test/sampling/remote_sensing`), verification enum (`self_report/third_party/registry`), contract 1–50, permanence 1–100, fee/price ≥ 0, unit minLength 1 | source-verified |
| Catalog load | `src/farmbench/catalog/loader.ts#loadEcosystemMarketCatalog` (+ `loadCatalogBundle`, line 303) | row is parsed at run startup; cross-reference validation checks `eligible_crop_ids` against the crop registry (`assertEcosystemMarketReferences`) | source-verified |
| Engine authority lookup | `src/farmbench/tools/registry/advanced-systems.ts` `enroll_ecosystem_market` (order 123) and `src/farmbench/tools/registry/programs.ts` `enroll_ecosystem_market_season` (order 24.4) | both resolve `programId` from `context.catalog.ecosystemMarkets.programs`; unknown id → `UNKNOWN_PROGRAM` (a caller name cannot synthesize a program) | source-verified |
| Practice/crop gate | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` | exact `program.practice === practice` and `program.eligible_crop_ids.includes(cropId)` | source-verified |
| Rate constant | `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` | `biodiversity: 1` credit per acre-year | source-verified |
| Term conversion | `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`; `#ecosystemShortTermProgram`; `#ecosystemEnrollmentRecordForSeason` | season path converts `contract_years` to `1` and `permanenceYears = min(5, 1) = 1` | source-verified |
| Observation catalogue | `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue` (used at `observe.ts:558`) | publishes `id`, `name`, `kind`, `practice`, `creditUnit`, `creditPriceCents`, `registryFeeCentsPerAcre`, `contractYears`, `creditRatePerAcreYear`, `eligibleCropIds`, `enablingTool` | source-verified |
| Observation omissions | same function | does **not** publish `measurement`, `verification`, `permanenceYears`, or the one-year short option (EB-17) | source-verified |
| Program catalog price/rate provenance | `src/farmbench/catalog/source-register.ts` | only carbon credit price and an average registry fee are registered; biodiversity 2200¢ and the 1/ac-yr rate are untracked (EB-12) | source-verified |

## End-to-end trace

- **Public tool / action**: `get_ecosystem_markets` (read; domain `ecosystem_markets`, phase `*`), `enroll_ecosystem_market` (domain `ecosystem_markets`, phase `*`), `enroll_ecosystem_market_season` (domain `programs`, phase `M/A/E`).
- **Registration / availability**: one `TOOL_REGISTRY` entry each (unique-name map throws on duplicate); no `placeholder`, no `available`/`prerequisite`; `availableToolsForState` admits all in the declared phases.
- **Handler**: catalog lookup by `programId` (`advanced-systems.ts:2110`, `programs.ts:1532`), then `ecosystemPracticeEligible` through `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:188`).
- **Engine mutation**: the row itself is static catalog; enrollment records copy `program.id` and `program.credit_unit` into `ecosystemMarkets.records` (`ecosystem-markets.ts:219-231`).
- **Scheduler / Night caller**: no Night step reads the catalog row for identity; `expireEcosystemRecordsForState` (`compliance.ts:346`) and `advanceFinancialLifecycles` (`financial-lifecycle.ts:250`) only re-consult catalog `programId` to price settlement.
- **Persisted state / invariants**: `ecosystemMarkets.records` validated by `src/farmbench/engine/state/invariants-advanced-systems.ts#assertEcosystemRecord` (required id/programId/practice/status, positive acres, valid dates, bounded uncertainty/permanence).
- **Observation / alert**: `get_ecosystem_markets` returns records only; the catalog catalogue is in the top-level observation `ecosystemPrograms`; per-record observation is in `buildSalesObservationSlices` (and can be pruned by the 900-char sales budget, EB-08).
- **Ledger / NAV settlement**: catalog price is consumed by `ecosystemCreditPaymentCents` at verify and settle; the `ecosystemCredits` NAV bucket prices from the shipped catalog in `scoring.ts#defaultEcosystemCreditsCents`.
- **Exact source symbols**: `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemPracticeEligible`, `ecosystemEnrollmentRecord`, `ecosystemProgramCatalogue`, `EcosystemProgramSchema`, `assertEcosystemMarketReferences`.

## Stage verdict

**Partially functional.** The row loads, is schema-validated, and is the only
authority the enrollment and settlement paths consult — an agent cannot
substitute a label for the `eco-biodiversity` row. The catalog identity is
nevertheless only partially exposed: the observation drops `measurement`,
`verification`, `permanence_years` and the one-year option (EB-17), so an agent
cannot see the measurement/verification obligations it is being held to; and the
biodiversity price/rate have no source-registration row (EB-12).

