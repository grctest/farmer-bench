# Stage 1 - Identity and catalog

**Question.** Is `welfare_certified` a real catalog program with a welfare
premium, exposed to the agent, and is its 365-day reachability claim honest?

**Verdict: PASS**, with a durability/renewal caveat carried to `CER-07`.

## Evidence matrix

| Gate | What was checked | Evidence | Verdict |
|---|---|---|---|
| Exposed | One catalog row with id `welfare_certified`, category `welfare`, premium 8, fee 1,500 c/ac, 1 annual record, 20% audit, `transition_years: 0`, nine livestock product ids | committed-artifact (`catalog/data/certifications/certifications.json`) + source-verified (`catalog/certifications.ts`, `catalog/schemas.ts#CertificationDefinitionSchema`) | PASS |
| Exposed | `get_certifications` is registered once, provider-visible, phase `*`, read-only | source-verified (`tools/registry/certification.ts#certificationToolEntries` order 77; no placeholder) | PASS |
| Reachable | `certificationUnreachableThisRun` is false for a zero-transition program on every day | source-verified (`certifications.ts#certificationUnreachableThisRun` L187: `transition_years * 365 > 365 - clock.day`) | PASS |
| Reachable | Cross-references resolve: every `crop_ids` id is a canonical crop; every `product_ids` id is a catalog product | source-verified (`catalog/loader.ts` L632-660 cross-checks) | PASS |
| Effective | The premium is a sale multiplier, not a memo (see stage 4) | source-verified (`resolveCertificationSale`, `sellLivestockProduct`) | PASS |
| Observable | Terms appear in `get_certifications.availablePrograms` and the welfare card | source-verified (`certification.ts` L409-432; `observe-views.ts#welfareCertificationView` L1102) | PASS |
| Durable | Status is clock-derived and there is no `expiresAt` writer or renewal action | source-verified (`certifications.ts#certificationStatus` L79; no writer found) | PARTIAL (`CER-07`) |
| Honest | A multi-year transition cannot certify in one run; welfare (0 years) can | source-verified (organic 3y unreachable on every day of a 365-day horizon; welfare reachable) | PASS |

## Trace

| # | Public tool/action (schema) | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1.1 | none (catalog load) | loaded once into the hashed bundle by `loadCatalogBundle` | `parseCertificationCatalog` validates shape, unique ids, known crop ids | none | none | catalog bundle only, not farm state | n/a | none | `catalog/certifications.ts#loadCertificationCatalog`; `catalog/loader.ts#buildCatalogBundle` | source-verified / committed-artifact |
| 1.2 | `apply_certification` (hand-written schema; `certification`/`certificationId`/`certification_id`/`program`, `acres`, `confirm`, `answers`, `notes`) | order 75, domain `certification`, phase `M/A/E`, no `available` predicate, no prerequisite, not a placeholder | `registry/certification.ts` L103 | reads catalog definitions through `certificationsWithTransitional`; no mutation on refusal | n/a | creates `CertificationApplicationState` only after all gates pass | refusal data only | fee posted only on success (stage 2) | `certification.ts#certificationToolEntries` | source-verified |
| 1.3 | `get_certifications` (generated read schema) | order 77, domain `certification`, phase `*`, `readOnly: true`, no gate | `registry/certification.ts` L400 | none | none | reads `extendedSystems.certifications.applications` and `programsState.applications` | publishes `availablePrograms[]` (`id,name,category,transitionYears,premiumPct,premiumCarryoverOnly,feeCentsPerAcre,auditProbabilityPct,annualRecordRequirement,eligibleCrops,eligibleProducts,reachableThisRun`) plus per-application status/records/audit schedule | none | `certification.ts` L409-432 | source-verified |
| 1.4 | `get_certifications` for `welfare_certified` on day 1 | same | same | none | none | none | `premiumPct: 8`, `transitionYears: 0`, `premiumCarryoverOnly: false`, `reachableThisRun: true`, `eligibleCrops: []` (feed crops are excluded by coverage), `eligibleProducts` = the nine product ids | none | `certifications.ts#certificationCoversCrop` L234 | source-verified (arithmetic from catalog + coverage) |
| 1.5 | Observation welfare card (inside `get_observation`, no separate tool) | always part of `buildObservation` when a herd or application exists | `observe-views.ts#welfareCertificationView` L1102 | none | none | reads applications and `farmWelfare` | publishes id/name/status/premium/fee/audit/record requirement/transition/carryover/activation note/productIds/processorOutlets/recordsComplete/recordCount/expectedRecords/herds | none | `observe-views.ts#welfareCertificationView`; `observe.ts#WelfareCertificationObservation` L2540 | source-verified |
| 1.6 | Contrast: `get_certifications` for `organic` | same | same | none | none | none | `premiumCarryoverOnly: true`, `reachableThisRun: false`, activation note "carryover only" | none | `certifications.ts#certificationActivationNote` L212 | source-verified |

## Why the reachability claim is honest

`certificationUnreachableThisRun` returns
`definition.transition_years * 365 > 365 - clock.day`. For any day in `1..365`
the right side is `0..364`, so any program with one or more transition years is
unreachable for the whole run, while welfare (0 years) is always reachable. The
catalog's organic row (3 years) is therefore correctly advertised as
carryover-only, and welfare is correctly advertised as in-year. This is a
source-derived impossibility argument, not a runtime claim.

## Exposed-surface notes

- `welfare_certified` is a catalog id, not a tool. The agent-facing tools are
  `apply_certification`, `log_certification_record`, `get_certifications` and
  (compliance domain) `reinstate_certification`. Each is registered exactly
  once; `TOOL_BY_NAME` would throw on a duplicate at module load.
- `eligibleCrops` is empty for welfare because `certificationCoversCrop` refuses
  every feed crop for a livestock-product program. That is correct, but the
  sales slice later re-publishes those same feed crops as `cropIds` without the
  product list (`WEL-06`).
- The welfare card and the grass-fed card import the shipped catalog JSON
  directly rather than the run's loaded bundle (`WEL-14`).

## Findings

- `CER-07` (Medium): no expiry writer or renewal; expiry appears in finance
  deadlines and an observation branch that can never fire.
- `WEL-14` (Low): static catalog import in observation views.
- `WEL-06` (Medium): sales slice mislabels the product scope (detailed in stage 6).
