# Stage 01 — Identity and catalog

**Verdict: Fully functional (source-verified).** The catalog row, engine constants, provider schema, quotation readouts and reachability flag all agree.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | One `organic_transitional` row in `src/farmbench/catalog/data/certifications/certifications.json`; registry entry `apply_certification`, `log_certification_record`, `get_certifications` in `certificationToolEntries`; no placeholder |
| Reachable | Pass | `transition_years: 0` ⇒ `certificationUnreachableThisRun` false for every day; `availableToolsForState` leaves the three tools visible (no `available`/`prerequisite`) in M/A/E |
| Executed | Pass (source) | Registration → handler → `createCertificationApplication` → `certificationStatus` |
| Effective | Pass | `certificationCoversCrop` reads the catalog `crop_ids`; `premium_pct` is the 9% applied by `resolveCertificationSale` |
| Observable | Pass | `get_certifications` returns `transitionYears`, `premiumPct`, `auditProbabilityPct`, `annualRecordRequirement`, `feeCentsPerAcre`, `eligibleCrops`, `reachableThisRun` |
| Settled | N/A at catalog stage | No mutation |
| Repeatable | Pass | Catalog row is static; identical every year |

## Terms verified

| Term | Catalog (`certifications.json`) | Engine (`certifications.ts`) | Source |
|---|---|---|---|
| id | `organic_transitional` | `ORGANIC_TRANSITIONAL_DEFINITION.id` | source-verified |
| transition years | `0` | `0` | source-verified |
| premium | `9` (%) | `9` | source-verified |
| fee | `1500` ¢/acre | `1_500` | source-verified |
| annual records | `2` | `2` | source-verified |
| audit probability | `35` (%) | `35` | source-verified |
| crop scope | 15 crops (corn, corn_early, soybean, winter_wheat, oats, sorghum, sunflower, canola, pumpkin, dry_bean, barley, potato, sugar_beet, alfalfa, cover_mix) | fallback definition uses `['*']` (see OT-08) | source-verified |

## Reachability claim ("only organic id reachable in one run")

- `organic` has `transition_years: 3` ⇒ `certificationUnreachableThisRun` computes `3 * 365 > 365 - clock.day` ⇒ always true inside one run. Enrolment returns `CONFIRM_REQUIRED` unless `confirm: true`; with `confirm` the status stays `applying` and no premium is paid because `activeCertifications` requires `certified`.
- `organic_transitional` has `transition_years: 0` ⇒ `certificationStatus` returns `certified` immediately (`certifiedAt = startedAt`).
- No other catalog row has `category: 'organic'` with `transition_years: 0`. **Claim is honest** (source-verified).

## Evidence matrix

| Concern | Tool / action | Schema | Predicate | Handler | Engine | Persisted | Observation | Symbol(s) | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| One registered row | `apply_certification`, `log_certification_record`, `get_certifications` | closed `inputSchema`; accepts `certification`/`certificationId`/`certification_id`/`program` aliases | phase `M/A/E` (or `*` for read) | `certificationToolEntries` | — | — | `get_certifications.availablePrograms` | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` | source-verified |
| Catalog row | — | — | — | — | `certificationStatus` | — | `availablePrograms` | `certifications.json`; `certificationStatus` | source-verified |
| Reachability | — | — | `transition_years * 365 > 365 - clock.day` | `definition` lookup | `certificationUnreachableThisRun` | — | `premiumCarryoverOnly`, `reachableThisRun` | `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` | source-verified |
| Registry admission | `providerVisibleTools` | — | `isAgentAdmitted` (no placeholder, not `agentSafe:false`) | — | — | — | every phase list via `availableToolsForState` | `src/farmbench/tools/registry.ts#providerVisibleTools` | source-verified |
| Catalog loading | — | — | — | — | — | — | `certificationRows()` reads `boundObservationCatalog?.certifications ?? certificationCatalog` | `src/farmbench/engine/observe-views.ts` | source-verified |

## Latent divergences (see findings)

- OT-08: the fallback `ORGANIC_TRANSITIONAL_DEFINITION` (used only if a custom bundle omits the row) has `crop_ids:['*']` and a different description; observation views (`certificationRows`) do not call `certificationsWithTransitional`, so a bundle without the row would behave differently in tools vs observation.
