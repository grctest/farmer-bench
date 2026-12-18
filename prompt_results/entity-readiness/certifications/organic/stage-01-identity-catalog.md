# Stage 1 - Identity and catalog (`organic`)

**Stage verdict: Pass with notes.** The `organic` definition loads with exactly the published terms, is exposed by `get_certifications`, and the 365-day unreachability is derived from the same data rather than a hard-coded claim. Two Low notes: a shadow engine fallback for `organic_transitional`, and the honest "carryover only" sentence is not actually shown for `organic`.

- Entity under audit: `organic` (USDA Organic).
- Fixed scenario: seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks, year 0 days 1-365.
- Evidence: `source-verified` and `committed-artifact` only; no runtime probe.

## What the design says

- `lat.md/compliance-trade.md#Certifications` - `certificationStatus` reports standing; `certificationDaysRemaining` counts the transition; `ORGANIC_TRANSITIONAL_DEFINITION` is the reachable one-season profile because "the catalog's three-year organic transition cannot pay inside 365 days". `committed-artifact`.
- `lat.md/catalog-loaders.md#Certifications and supply shocks` - the three-year `organic` transition is carried in catalog data, and the parser rejects duplicate ids and unknown crop ids. `committed-artifact`.
- `lat.md/information-programs.md#Programs` - certification records are the typed multi-year case: `startedAt`, precomputed `certifiedAt`, optional `expiresAt`, suspension bounds, compared on absolute days. `committed-artifact`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `organic` catalog row exists with the audited terms | `committed-artifact` | `src/farmbench/catalog/data/certifications/certifications.json:4-32` | `transition_years: 3`, `premium_pct: 18`, `fee_cents_per_acre: 3000`, `annual_record_requirement: 1`, `audit_probability_pct: 25`, 15 crop ids |
| The catalog schema admits and types those fields | `source-verified` | `src/farmbench/catalog/schemas.ts#CertificationDefinitionSchema` (lines 446-474), `#CertificationCatalogSchema` (477-485) | transition 0..10, audit/premium 0..100, fee >= 0, annual >= 0, crop ids min 1 |
| Loader validates duplicate ids and crop references | `source-verified` | `src/farmbench/catalog/certifications.ts#parseCertificationCatalog`, `#loadCertificationCatalog` | duplicates rejected; crop ids must be in `CROP_IDS` or `*` |
| Only one registration of each certification tool | `source-verified` | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 173 spreads `certificationToolEntries` once); `TOOL_BY_NAME` throws on duplicates | one `apply_certification`, one `log_certification_record`, one `get_certifications` |
| `get_certifications` is provider-visible, phase `*`, read-only | `source-verified` | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (order 77); `src/farmbench/tools/registry.ts#providerVisibleTools` | admitted; no `placeholder`, no `agentSafe:false` |
| `organic` is published by the read tool with its terms | `source-verified` | `src/farmbench/tools/registry/certification.ts` lines 408-432 (`availablePrograms`) | id, name, category, transitionYears, premiumPct, premiumCarryoverOnly, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, eligibleCrops, reachableThisRun |
| The 365-day reachability claim is honest | `source-verified` | `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` (187-192), `#certificationDaysRemaining` (143-155) | `3*365 > 365 - day` is true for every day 1..365 in year 0; applying day 1 leaves 1,095 days remaining against a 365-day run |
| Transition is clock-derived, not a stored label | `source-verified` | `#certificationStatus` (79-105), `#certificationOrdinal` (62-64) | status is `applying` until `startedAt + transition_years*365`; stored status is only a fallback |
| `organic` is not silently replaced by a one-season profile | `source-verified` | `#certificationsWithTransitional` (175-184) | the fallback is appended only when the catalog lacks `organic_transitional`; it never rewrites `organic` |
| `get_programs` does not carry certification rows | `source-verified` | `src/farmbench/tools/registry/observe.ts` line 1304 onward | it is the FSA/CRP program readout; certification status is the `get_certifications` surface, as the prompt's `get_certifications`/`get_programs` alternative allows |
| A committed scripted driver exercises the organic *category* in-year only through `organic_transitional` | `committed-artifact` | `src/farmbench/runner/scripted.ts#certification_welfare_sale` (809-831) | applies `organic_transitional`, 10 acres, then sells 100 bu corn - no `organic` driver |

## Full trace

| Trace field | Value |
|---|---|
| Public tool/action and exact schema | `get_certifications` (order 77, phase `*`, `readOnly: true`), no hand-written schema - generated read-only fallback surface from `fallbackArgKeysFor`; `apply_certification` (order 75, `M/A/E`) schema at `registry/certification.ts:89-102` (certification/certificationId/certification_id/program, acres, confirm, answers, notes). |
| Registration and availability predicate | `certificationToolEntries` spread once into `TOOL_REGISTRY` (`registry.ts:173`); no `available(state)` and no `prerequisite` gate on any certification tool; phase filter only. |
| Handler | `get_certifications` invoke at `registry/certification.ts:400-505`; `definitionsFrom(context)` = `certificationsWithTransitional(catalog.certifications.certifications)`. |
| Engine mutation | None for the read. `certificationUnreachableThisRun`, `certificationDaysRemaining`, `certificationExpectedRecords`, `certificationRecordsComplete` are pure. |
| Scheduler / Night caller | None for identity/reachability; the transition clock is advanced by `advancePhase`/`runTick` only as ordinary time. |
| Persisted state and invariants | No application is persisted by a read. `CertificationApplicationState` (`state/compliance-state.ts:19-36`) is the shape; `assertCertifications` (`state/invariants-extra.ts:900-955`) validates it. |
| Observation / alert | `get_certifications` `availablePrograms` row carries `premiumCarryoverOnly` and `reachableThisRun`; `buildObservation` carries no organic-specific card (see stage 6). |
| Ledger / NAV settlement | None. The 18% premium is a sale-time multiplier only (stage 4); NAV treats the fee as 0 while `applying` (`engine/scoring.ts:861-870`). |
| Exact source symbols | `certifications.json` rows `organic`, `organic_transitional`; `engine/certifications.ts#certificationUnreachableThisRun`, `#certificationActivationNote`, `#certificationsWithTransitional`, `#ORGANIC_TRANSITIONAL_DEFINITION`; `tools/registry/certification.ts#certificationToolEntries`; `catalog/certifications.ts#parseCertificationCatalog`. |
| Evidence class | `source-verified` (code), `committed-artifact` (catalog, scripted driver, docs). |

## Findings in this stage

- **CER-36 (Low)** - `ORGANIC_TRANSITIONAL_DEFINITION` is a second hard-coded authority for the same id (`crop_ids: ['*']`) that can drift from the catalog row (15 crop ids). Today the catalog wins.
- **CER-40 (Low)** - `certificationUnreachableThisRun` assumes the run ends at day 365 of the current year, ignoring `yearIndex` and any longer configured horizon.

## What would verify it (not run)

A fixed-seed dispatcher call of `get_certifications` on the standard opening asserting the `organic` row's five terms and `reachableThisRun: false`; and the same call after `apply_certification {certification:'organic', confirm:true}` asserting `daysRemaining: 1095` and status `applying`.
