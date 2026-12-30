# Stage 1 — Identity and catalog

Scope: `organic` catalog/profile loads with three-year transition, 18% premium,
3,000¢/acre, 1 record/year and 25% audit; `get_certifications` exposes it; the
365-day unreachability claim is honest.

## Outcome

**Source-verified, honest and exposed.** The catalog row is exactly as described,
the catalog loader validates it, `get_certifications` exposes it with
`reachableThisRun: false`, and `certificationStatus` provably cannot reach
`certified` anywhere inside a 365-day run.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool / action | `get_certifications` (read-only, phase `*`; `src/farmbench/tools/registry/certification.ts:383`), plus `apply_certification` (`:73`) and `log_certification_record` (`:248`) |
| Registration / availability | `certificationToolEntries` spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:174`); no placeholder, no `available` predicate; `providerVisibleTools`/`exportToolSchemas` include it; phases `M/A/E` for mutations and `*` for the read |
| Catalog row | `src/farmbench/catalog/data/certifications/certifications.json` — `id: "organic"`, `transition_years: 3`, `premium_pct: 18`, `fee_cents_per_acre: 3000`, `annual_record_requirement: 1`, `audit_probability_pct: 25`, 15 `crop_ids`, description states carryover-only |
| Catalog loader | `src/farmbench/catalog/certifications.ts#loadCertificationCatalog` → `parseCertificationCatalog` (validates duplicates and unknown crop ids); `src/farmbench/catalog/loader.ts` loads `certifications` |
| Handler | `get_certifications` maps every definition to `availablePrograms` and every persisted application to `certifications` (`src/farmbench/tools/registry/certification.ts:397+`) |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | not applicable (read) |
| Persisted state / invariants | `extendedSystems.certifications.applications: CertificationApplicationState[]`; `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` via `src/farmbench/engine/state/invariants.ts:217` |
| Observation / alert | `src/farmbench/engine/observe-views.ts:2382` (`sales.credentials.availablePrograms` with `reachableThisRun`, `premiumCarryoverOnly`, `eligibleCrops`, `auditProbabilityPct`, `annualRecordRequirement`); `buildObservation` publishes it at `src/farmbench/engine/observe.ts:6014` |
| Ledger / NAV settlement | none at catalog level |
| Evidence class | `source-verified` |

## Lifecycle gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Pass** | One registry entry each for `apply_certification`, `log_certification_record`, `get_certifications`; correct domain `certification`; provider-visible; no shadow registration |
| Reachable | **Pass for catalog read** | `get_certifications` is phase `*` and ungated; the catalog row is visible from day 1 |
| Executed | n/a (read) | — |
| Effective | n/a (read) | — |
| Observable | **Pass** | `availablePrograms` publishes the row and the unreachability flag |
| Settled / durable | n/a | — |
| Repeatable | n/a | — |

## Trace detail

1. **Catalog.** `certifications.json` row `organic` carries the exact published
   terms: `transition_years: 3`, `premium_pct: 18`, `fee_cents_per_acre: 3000`,
   `annual_record_requirement: 1`, `audit_probability_pct: 25`. Its description
   says the premium “is carryover-only and cannot be earned within one 365-day
   run”, so the disclosure is written into the catalog itself.
2. **Load.** `loadCertificationCatalog` (`src/farmbench/catalog/certifications.ts`)
   validates the assembled JSON through `CertificationCatalogSchema` and rejects
   duplicate ids or unknown `crop_ids`. `src/farmbench/catalog/loader.ts` attaches
   it to `LoadedCatalogBundle.certifications`.
3. **Definition source.** `certificationToolEntries` resolves definitions with
   `certificationsWithTransitional(context.catalog.certifications.certifications)`
   (`src/farmbench/engine/certifications.ts:169`). Because the catalog already
   contains `organic_transitional`, this returns the catalog unchanged; there is
   no duplicate definition. `get_certifications` lists `organic` and
   `organic_transitional` as separate programs.
4. **Exposure.** `get_certifications` is registered at order 77 with `phase: '*'`
   and `readOnly: true`, is admitted by `isAgentAdmitted`, and is not hidden by
   any `available` predicate or domain prerequisite. Its `availablePrograms` row
   for `organic` includes `premiumCarryoverOnly: true`, `reachableThisRun: false`,
   `eligibleCrops`, `auditProbabilityPct: 25` and `annualRecordRequirement: 1`.
   The observation `sales.credentials.availablePrograms` mirrors the same row.
   `get_programs` (observe, order 30) is FSA/CRP-only and intentionally does not
   list certification programs; certification disclosure lives on
   `get_certifications` and the observation credentials slice.
5. **Honesty of the 365-day claim (source arithmetic).**
   `certificationUnreachableThisRun` (`src/farmbench/engine/certifications.ts:187`)
   returns `transition_years * 365 > 365 - clock.day`. For `organic` that is
   `1095 > 365 - day`, true for every `day` in 1..365.
   Independently, `createCertificationApplication` sets
   `certifiedOrdinal = certificationOrdinal(clock) + 1095`, so the earliest
   possible `certifiedAt` is ordinal `1 + 1095 = 1096` (yearIndex 3, day 1).
   A 365-day run ends at ordinal 365. `certificationStatus`
   (`src/farmbench/engine/certifications.ts:79`) therefore always returns
   `applying` for `organic` in year 0. `certificationDaysRemaining` returns a
   positive value ≥ 731 on day 365 and `certificationExpectedRecords` returns 0.
6. **`organic_transitional` is distinct, not a shadow.** The reachable one-season
   profile is a real catalog row (`id: "organic_transitional"`, transition 0,
   9% premium, 35% audit, 1,500¢/acre, 2 records). It is a different certification
   id, so enrolling `organic` cannot silently receive the transitional premium.

## Findings

No defect in this stage. The unreachability is honest, disclosed design, not a
gap. The two related disclosure gaps are tracked under CER-09 (enrolled acres /
cap) and CER-08 (observation next-tool hint).

