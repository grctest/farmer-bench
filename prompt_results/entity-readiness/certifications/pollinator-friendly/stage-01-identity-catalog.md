# Stage 1 - Identity and catalog

**Verdict: Partial.** `pollinator_friendly` is one real catalog program with honest one-season reachability, exposed by `get_certifications`. It is not exposed by `get_programs`, and its premium is a flat percentage gated by a habitat predicate rather than a habitat-scaled premium.

Worked example: seed `1`, `realism_v1`, `standard` opening, 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Reality | Evidence | Class |
|---|---|---|---|
| Exposed - exactly one registry entry | One catalog row `pollinator_friendly`; the engine has no shadow pollinator definition (only `ORGANIC_TRANSITIONAL_DEFINITION`, which `certificationsWithTransitional` skips when the id exists). | `src/farmbench/catalog/data/certifications/certifications.json:123-143`; `src/farmbench/engine/certifications.ts:25-37,174-184` | source-verified + committed-artifact |
| Exposed - schema admits the category | `CertificationDefinition.category` includes `'pollinator'`; the catalog schema does too. | `src/farmbench/engine/certifications.ts:40-58`; `src/farmbench/catalog/schemas.ts:454` | source-verified |
| Exposed - provider-visible | `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification` are registered once, not placeholders. | `src/farmbench/tools/registry/certification.ts:79-508`; `src/farmbench/tools/registry/compliance.ts:1039-1189`; `src/farmbench/tools/registry.ts:173` | source-verified |
| Exposed - `get_certifications` | `availablePrograms` is built from every definition, including `pollinator_friendly`, with terms and `reachableThisRun`. | `src/farmbench/tools/registry/certification.ts:400-432` | source-verified |
| Exposed - `get_programs` | `get_programs` returns only FSA/CRP-derived rows; certifications live in `extendedSystems.certifications`, which it never reads. | `src/farmbench/tools/registry/observe.ts:1304-1410` | source-verified |
| Reachable - 365-day honesty | `transition_years: 0`; `certificationUnreachableThisRun` is `0 > 365 - day` = false on every day; activation note says "certified on application". | `certifications.json:127`; `src/farmbench/engine/certifications.ts:187-192,212-226` | source-verified |
| Terms - catalog values | 6% premium, 1,000 cents/acre, 1 record/year, 15% audit, 0 transition, crops sunflower/canola/pumpkin/dry_bean/alfalfa/cover_mix/soybean, no product ids. | `certifications.json:123-143` | committed-artifact |
| Terms - habitat-based premium | Habitat/practice gates enrolment (`certificationPracticeReady`), but the premium itself is the flat `premium_pct` (6%) prorated by acres/sale units; no habitat acres, quality or apiary factor enters the price. | `src/farmbench/engine/certifications.ts:275-334,441-524` | source-verified |
| Durable status | Status is clock-derived from `startedAt`/`certifiedAt`; `expiresAt` has no production writer. | `src/farmbench/engine/certifications.ts:79-105,114-140` | source-verified |

## Trace

| Element | Value |
|---|---|
| Public surface | `get_certifications` (read-only, phase `*`), `apply_certification`, `log_certification_record` (phase `M/A/E`), `reinstate_certification` (compliance domain, `M/A/E`). |
| Exact schema | `apply_certification`: `certification`, `certificationId`, `certification_id`, `program`, `acres`, `confirm`, `answers`, `notes` (`additionalProperties: false`). `log_certification_record`: application id aliases, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` 1..365, `yearIndex` >= 0. `get_certifications` and `reinstate_certification` use generated fallback schemas. |
| Registration / availability | `certificationToolEntries` in the certification domain; no `available` predicate and no prerequisite domain, so only phase gates apply (`src/farmbench/tools/registry.ts:173`; `src/farmbench/engine/tools/registry-types.ts` phase helper). |
| Catalog load | `loadCertificationCatalog` -> `catalog.certifications.certifications` -> `catalogSystemOptions` (`src/farmbench/engine/systems.ts:112`). |
| Engine mutation | No mutation in this stage; identity only. |
| Persisted state | `extendedSystems.certifications.applications[]` (`CertificationApplicationState`), validated by `assertCertifications` (`src/farmbench/engine/state/invariants-extra.ts:899-955`). |
| Observation | `observation.sales.credentials.certifications[]` carries id, certificationId, name, status, recordCount, expectedRecords, recordsComplete, cropIds, transitionYears, auditChancePct, feeCentsPerAcre, premiumPct, enablingTool (`src/farmbench/engine/observe-views.ts:1622-1659`). |
| Alerts / deadlines | Expiry deadline is dead (`expiresAt` never written); reinstatement deadline exists while `suspendedUntilDay` is set (`src/farmbench/engine/observe-alerts.ts:759-782`). |
| Ledger / NAV | No posting in this stage; `certificationNavCents` later books `+feeCents` certified / `-feeCents` suspended in holding NAV (`src/farmbench/engine/scoring.ts:861-870`). |
| Source symbols | `certificationToolEntries`, `certificationStatus`, `certificationUnreachableThisRun`, `certificationsWithTransitional`, `ORGANIC_TRANSITIONAL_DEFINITION`. |
| Evidence class | source-verified; catalog values committed-artifact; runtime behavior **not re-probed**. |

## Findings

- **PF-N8 (Medium)** - `get_programs` does not expose certifications at all, and no pollinator-specific view exists; only the generic credentials slice names it.
- **CER-07 (Low)** - the catalog identity is durable, but the declared `expiresAt` status branch and expiry deadline are dead because nothing writes `expiresAt`.
