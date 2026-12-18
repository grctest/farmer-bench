# Stage 1 - Identity and catalog

**Verdict: Fully functional.** The `grass_fed` certification is a real catalog identity, loads through the validated catalog path, is exposed by the certification read tool, and is honestly in-year reachable at the declared 365-day horizon.

Coordinates: seed `grass-fed-audit-2026` (declared, no draw evaluated), ruleset `realism_v1`, opening `standard` (40-acre lease `F-001`, layer herd `H-001`, 10,000,000 cents cash, year 0 day 1 morning tick 0), horizon 365 days / 1,460 ticks.

## What the design intends

`lat.md/compliance-trade.md` (Certifications) says certification applications, practice records, audits, premiums and suspension follow a lifecycle; `certificationCoversCrop` bounds a definition to its crops and `resolveCertificationSale` pays the premium only when `certificationRecordsComplete` passes. `lat.md/information-programs.md` says certification records are the typed multi-year case with `startedAt`, a precomputed `certifiedAt`, optional `expiresAt` and suspension bounds compared on absolute-day ordinals. The prompt requires `grass_fed` to be a pasture-based livestock claim with catalog terms carrying a grass-fed premium.

## Trace

1. **Public surface: catalog data.** `src/farmbench/catalog/data/certifications/certifications.json` lines 86-99 define `{id: "grass_fed", name: "Grass-Fed", category: "grass_fed", transition_years: 0, audit_probability_pct: 20, premium_pct: 10, fee_cents_per_acre: 1200, annual_record_requirement: 1, crop_ids: [corn, oats, barley, sorghum, alfalfa, cover_mix], product_ids: [milk, wool, cull-cow, lamb], description: "...the 10% grass-fed premium is reachable in-year once grazing or forage records exist..."}`. Evidence: **source-verified**.
2. **Loader and validation.** `src/farmbench/catalog/certifications.ts#parseCertificationCatalog` validates the TypeBox schema and rejects duplicate ids and unknown `crop_ids` (with `*` allowed). `src/farmbench/catalog/loader.ts#buildCatalogBundle` performs the cross-domain check that every `product_ids` entry names a real product. Both pass for the shipped row (`milk`, `wool`, `cull-cow`, `lamb` exist in `src/farmbench/catalog/data/products/livestock.json`). Evidence: **source-verified**.
3. **Registration and availability.** `src/farmbench/tools/registry/certification.ts#certificationToolEntries` registers exactly three tools: `apply_certification` (order 75), `log_certification_record` (76) and `get_certifications` (77, read-only, phase `*`). A name-indexed registry (`src/farmbench/tools/registry.ts#TOOL_BY_NAME`) throws on duplicates, and a registry-wide search finds each name exactly once; none is a placeholder (`PLACEHOLDER_TOOL_NAMES` is derived from `placeholder === true`), and none carries an `available` predicate or `prerequisite` domain, so all three are provider-visible in their declared phases. Evidence: **source-verified**.
4. **Engine identity view.** `src/farmbench/engine/certifications.ts#CertificationDefinition` is the structural view; `#isLivestockProductCertification` classifies `welfare` and `grass_fed`; `#certificationCoversCrop` returns true for the four product ids and false for every feed crop (a livestock-product program never pays a grain premium). `#ORGANIC_TRANSITIONAL_DEFINITION` is the separate one-season organic profile; it does not shadow `grass_fed`. Evidence: **source-verified**.
5. **Readout.** `get_certifications` maps every definition into `availablePrograms` with `premiumPct`, `feeCentsPerAcre`, `auditProbabilityPct`, `annualRecordRequirement`, `premiumCarryoverOnly` from `#certificationUnreachableThisRun`, `reachableThisRun` and `eligibleCrops` filtered through `#certificationCoversCrop`. For `grass_fed` that yields `premiumCarryoverOnly: false`, `reachableThisRun: true`, `eligibleCrops: []` (the feed-crop list is honestly filtered out) and `eligibleProducts: [milk, wool, cull-cow, lamb]`. Evidence: **source-verified**.
6. **365-day reachability honesty.** `#certificationUnreachableThisRun` returns `transition_years * 365 > 365 - clock.day`. `grass_fed` has 0 transition years, so it can never be flagged unreachable and is certified on application (`#createCertificationApplication` sets `certifiedAt = startedAt` when `transitionDays === 0`). A multi-year transition (e.g. `organic` at 3 years) is flagged and `apply_certification` returns `CONFIRM_REQUIRED` unless `confirm: true`. This is honest for the declared one-year horizon. Caveat: the helper knows only the current 365-day window, not a multi-year run horizon, so a 1-year transition started on day 1 is flagged unreachable even in a two-year run. Evidence: **source-verified**; horizon assumption from the prompt.
7. **Observation identity.** `src/farmbench/engine/observe-views.ts#grassFedCertificationView` finds the catalog row by `category === 'grass_fed'`, is absent when there is no grazing herd, pasture, paddock or application, and otherwise publishes terms, `premiumCarryoverOnly`, `activationNote`, `productIds`, records, grazing herds, pasture and eligibility. It is attached by `#buildObservationTail` as `grassFedCertification` (`src/farmbench/engine/observe.ts` lines 5340 and 6049). Evidence: **source-verified**.

## Evidence matrix

| Claim | Authority | Evidence class | Result |
|---|---|---|---|
| `grass_fed` row exists with 10% premium, 1,200c/acre, 1 record, 20% audit, 0 transition | `catalog/data/certifications/certifications.json` | source-verified | pass |
| Catalog row validates (schema, duplicate ids, crop refs) | `catalog/certifications.ts#parseCertificationCatalog` | source-verified | pass |
| `product_ids` resolve to real products | `catalog/loader.ts#buildCatalogBundle` | source-verified | pass |
| Exactly one registration each for apply/log/get | `tools/registry/certification.ts#certificationToolEntries`, `tools/registry.ts#TOOL_BY_NAME` | source-verified | pass |
| No placeholder, no availability gate, no prerequisite | `tools/registry.ts#availableToolsForState`, `#PLACEHOLDER_TOOL_NAMES` | source-verified | pass |
| Read tool exposes row and reachability | `tools/registry/certification.ts#get_certifications` | source-verified | pass |
| Feed crops cannot pay the product premium | `engine/certifications.ts#certificationCoversCrop` | source-verified | pass |
| In-year reachability claim is honest at a 365-day horizon | `engine/certifications.ts#certificationUnreachableThisRun` | source-verified | pass |

## Findings

No new finding. (The "reachability helper ignores multi-year horizons" caveat is recorded in stage 2 as context, not as an entity defect, because the declared horizon is one year.)
