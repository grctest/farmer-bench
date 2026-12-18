# Verification and limits — `home_place_40`

## Persona and evidence record

- Fixed seed: `1` (used only for reasoning; nothing was executed).
- Ruleset: default/`standard` ruleset, single realism mode (1 m grid, zones on).
- Opening scenario: `standard` (canonical opening via `buildStartingState`).
- Horizon: 365 days / 1,460 ticks, four phases per day.
- Runtime **not re-probed**: no `bun test`, no check chain, no live model provider, no dispatcher probe, no authorized-probe recording (`assertProbeAuthorized` would refuse one anyway).

## Read

- All top-level design docs under `lat.md/` (60 Markdown files; the full set was read in this audit, including `land-water`, `scoring`, `finance`, `finance-night`, `crops`, `engine-support`, `simulation`, `state-model`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `core-primitives`, `invariants`, `architecture`, `design-decisions`, and the remaining domain pages), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were deliberately excluded as the prompt requires.
- `src/farmbench/catalog/data/parcels.json`, `src/farmbench/catalog/data/land-auctions/auctions.json`.
- Engine: `catalog/parcels.ts`, `catalog/loader.ts` (parcel checks), `scenario.ts`, `state/land-state.ts`, `state/field-state.ts`, `state/invariants.ts` (`assertLand`, `assertLeaseRentObligations`, uniqueness sweep), `parcel-transfers.ts`, `lease-shared.ts`, `lease-engine.ts`, `leases.ts`, `financial-lifecycle.ts`, `finance/obligations-night.ts` (`leaseRentNight`, `upcomingObligationItems`, `postUncoveredObligation`), `finance/lending-night.ts` (`settlementSweepsNight`), `finance/transfers-night.ts` (CRP rental), `finance.ts` (`repayTermLoan`, `serviceDueTermLoans`), `lender.ts` (`lienSaleGuard`, `landMortgageLoanId`, `landMortgageLoans`), `scoring.ts` (`computeNav`, `computeDetailedNav`, `forcedLiquidationBreakdown`, `environmentalQualityBreakdown`, `landMarketValueCents`, `contractedLeaseRentCents`, `outstandingObligationsCents`), `property-tax.ts`, `reputation.ts`, `soil.ts`, `field-history.ts`, `field-zones.ts`, `realism/zone-nav.ts`, `realism/zone-observation.ts`, `tile-drainage.ts`, `automation.ts`, `agronomy-field-weather.ts`, `water-rights.ts`, `weather.ts`, `yield.ts`, `crop-completion-harvest.ts`.
- Tools: `tools/registry/leases.ts`, `tools/registry/land-auctions.ts`, `tools/registry/observability.ts`, `tools/registry/field-work.ts`, `tools/registry/infrastructure.ts`, `tools/registry.ts` (required-arg projection), `tools/input-schema-fallbacks.ts`.
- Prior reports in this folder were consulted only after the source pass, for finding-id crosswalks (marked historical below). They were overwritten by this report.

## Not run

- No tests, no golden hashes, no reference-year script, no dispatcher/session probe, no model provider. Nothing in this audit was observed at runtime.
- No repository file outside `prompt_results/entity-readiness/land/home-place-40/` was modified.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | every stage claim and every finding |
| committed-artifact | `parcels.json` and `auctions.json` rows (committed data files) |
| runtime-probed | none |
| historical | prior report ids (LAND-A..E, HP-01..HP-05) used only for the crosswalk |

## Confidence

- High: HP40-01, HP40-03, HP40-04, HP40-05, HP40-07, HP40-09, HP40-10, HP40-11, HP40-12, HP40-14 (direct reads of small handlers/helpers).
- Medium: HP40-02 and HP40-08 (multi-step tool flows reasoned from handlers; no runtime replay), HP40-06 (calibration intent ambiguous), HP40-13 (depends on lot kind), HP40-15 (valuation-policy question).
- Low: all economic magnitudes. The parcel catalog is `estimate`/`low` provenance and no fixed-seed run was authorized; source arithmetic cannot establish profitability.

## What source evidence can and cannot establish

Source-derived arithmetic proves structural impossibilities (for example: the home-place rent lot can never be bid while the parcel is held, or the buyout price is the CRP strip's 180,000¢/acre). It cannot prove that a dispatcher path succeeds end to end, that a seed is profitable, or that a Night posting fires as reasoned. Those remain unprobed and are marked as such.
