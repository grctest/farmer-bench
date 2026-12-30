# Stage 1 — Identity and catalog

## Scope

Verify that `welfare_certified` loads from the catalog with welfare terms, is
exposed by the public read surface, and that its in-year reachability claim is
honest (a multi-year transition cannot become certified inside one 365-day run).

## Stage verdict

**Fully functional** (source-verified). The catalog row, loader validation,
tool readout and observation projection all resolve `welfare_certified`, and the
0-year transition makes the 8% premium reachable inside the run.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `welfare_certified` exists with welfare category, 0 transition years, 20% audit, 8% premium, 1,500c/acre fee, 1 annual record | source-verified | `src/farmbench/catalog/data/certifications/certifications.json` |
| Coverage is livestock-only: `product_ids` = eggs, milk, wool, pork, cull-cow, graded-carcass, spent-hens, lamb, meat-chicken; feed `crop_ids` (corn, oats, barley, sorghum, alfalfa, cover_mix) never pay | source-verified | `src/farmbench/engine/certifications.ts#certificationCoversCrop`, `#isLivestockProductCertification` |
| Loader rejects unknown `product_ids` and validates the schema | source-verified | `src/farmbench/catalog/loader.ts` (certifications validation), `src/farmbench/catalog/schemas.ts` (`product_ids`) |
| Catalog row is loaded into the run bundle (`certifications.certifications`) | source-verified | `src/farmbench/catalog/loader.ts#loadCatalogBundle` |
| `get_certifications` exposes program terms: `premiumPct`, `feeCentsPerAcre`, `auditProbabilityPct`, `annualRecordRequirement`, `eligibleProducts`, `eligibleCrops` (empty for welfare), `reachableThisRun`, `premiumCarryoverOnly` | source-verified | `src/farmbench/tools/registry/certification.ts#get_certifications` |
| `welfareCertificationView` publishes the same terms plus `productIds`, `processorOutlets`, `minimumStandard`, `activationNote` | source-verified | `src/farmbench/engine/observe-views.ts#welfareCertificationView` |
| Observation `sales.availablePrograms` lists the row with `eligibleProducts` | source-verified | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` |
| `get_programs` does **not** list certifications | source-verified | `src/farmbench/tools/registry/observe.ts#get_programs` (FSA/CRP only) — **CER-15** |
| 365-day reachability claim is honest: `certificationUnreachableThisRun` is `0*365 > 365 - day` = false | source-verified | `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` |

## Full trace (public surface → settlement)

- **Public tool / schema**: `get_certifications` (order 77, domain
  `certification`, phase `*`, `readOnly: true`), schema in
  `src/farmbench/tools/registry/certification.ts#certificationToolEntries`.
- **Registration / availability**: spread once into `TOOL_REGISTRY`
  (`src/farmbench/tools/registry.ts`, `...certificationToolEntries`); no
  placeholder, no state prerequisite; reachable in every phase.
- **Handler**: `get_certifications.invoke` maps
  `definitionsFrom(context)` (catalog + `certificationsWithTransitional`).
- **Engine mutation**: none (read-only).
- **Persisted state**: reads `extendedSystems.certifications.applications` and
  `programsState.applications`; no writes.
- **Observation**: `welfareCertificationView` assembled into `buildObservation`
  (`observation.welfareCertification`); `sales.availablePrograms` counterpart.
- **Ledger / NAV**: none.
- **Activation note**: `certificationActivationNote` returns
  `"certified on application; the premium pays only at a processor outlet with
  complete records"` for welfare.

## Walk findings

- The catalog display name is `Animal Welfare Certified` while the prompt and
  report use "Welfare certified"; the id `welfare_certified` is the contract and
  is consistent across catalog, loader, tools and observation.
- `welfare_certified`'s catalog `crop_ids` are feed crops; the coverage
  authority deliberately filters them out of every premium lookup. No feed-crop
  premium path exists.
- `get_certifications` filters `eligibleCrops` through `certificationCoversCrop`,
  so the readout advertises `eligibleCrops: []` and the nine
  `eligibleProducts` — honest.
