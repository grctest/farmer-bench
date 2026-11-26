# Stage 1 — Identity, service ID and discovery

**Question.** Are the six programs resolvable with the exact published terms, is there no `hire_inspector` tool, and are enrollment / reinstatement / query tools exposed exactly once with provider-visible schemas?

**Stage verdict.** **Partially functional.** Catalog identity and one-registration invariants hold; the audit probability and record burden are absent from the provider-facing program read, and the recovery tool lives in the `compliance` domain rather than `certification`, so a provider that discovers by domain cannot find the full counterparty identity. All claims in this stage are **source-verified**.

## Evidence matrix

| Claim | Evidence (exact symbol / line) | Class | Gate |
|---|---|---|---|
| Six programs with exact terms | `src/farmbench/catalog/data/certifications/certifications.json:5-81` — organic 3/25/18/3000, organic_transitional 0/35/9/1500, welfare_certified 1/20/8/1500, grass_fed 1/20/10/1200, local_csa 0/10/12/800, pollinator_friendly 2/15/6/1000 (`transition_years`/`audit_probability_pct`/`premium_pct`/`fee_cents_per_acre`) | source-verified | Exposed |
| Loader validates and rejects duplicate IDs / unknown crops | `src/farmbench/catalog/certifications.ts#loadCertificationCatalog:13`, `#parseCertificationCatalog:24-49` | source-verified | Exposed |
| Fallback transitional definition is not a shadow registration | `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION:23`, `#certificationsWithTransitional:123-132` (appends only when catalog lacks the id; catalog has it) | source-verified | Exposed |
| No inspector-booking tool | grep of `src/` for `hire_inspector` returns zero matches; no registry entry implies one | source-verified | Exposed (intentional gap) |
| Four tools registered exactly once each | `src/farmbench/tools/registry/certification.ts#certificationToolEntries:37` → spread at `src/farmbench/tools/registry.ts:153`; `reinstate_certification` at `src/farmbench/tools/registry/compliance.ts:903` → spread at `registry.ts:158`; `TOOL_REGISTRY:380`, `TOOL_BY_NAME` duplicate guard `:432-441`, `providerVisibleTools():520`, `exportToolSchemas():586` | source-verified | Exposed |
| Provider schema admits enrollment/records/reinstatement canonical args | generated closed schemas from `registry.ts#fallbackInputSchema:243`, `input-schema-fallbacks.json` per-tool keys (`apply_certification`: `acres`,`certification`; `log_certification_record`: `applicationId`) and `COMMON_TOOL_ARG_KEYS:422` (`applicationId`, `acres`) | source-verified | Exposed |
| Audit terms not discoverable to agent | `src/farmbench/tools/registry/certification.ts:225-232` exposes only `id,name,category,transitionYears,premiumPct,feeCentsPerAcre`; `audit_probability_pct` and `annual_record_requirement` appear only in `catalog/schemas.ts:355,358` and `certifications.ts:48,51,222,257` — no tool/observation reader | source-verified | Observable ✗ |
| Recovery tool domain mismatch | `compliance.ts:904` declares `domain:'compliance'`; no certification-domain recovery entry | source-verified | Observable ✗ |

## Full trace

- **Public tool/action + exact schema.** `apply_certification` (`domain:'certification'`, `action:'apply_certification'`, `phase:'M/A/E'`, `registry/certification.ts:41-46`), `log_certification_record` (`:164-169`), `get_certifications` (`:210-216`, `readOnly:true`), `reinstate_certification` (`domain:'compliance'`, `action:'reinstate_certification'`, `phase:'M/A/E'`, `compliance.ts:903-908`). Schemas are generated closed objects (`additionalProperties:false`) built by `registry.ts:392-402`, `:243-256`, from `src/farmbench/tools/input-schema-fallbacks.json` and `COMMON_TOOL_ARG_KEYS`. Provider projection is `exportToolSchemas()` (`registry.ts:586-644`) over `providerVisibleTools()` (`:520`); no certification tool is a placeholder (`:565-569`).
- **Registration / availability predicate.** `TOOL_REGISTRY` assembled once at `registry.ts:380-429`, sorted by `order` (75/76/77/77.5), uniqueness asserted at `:432-441`. `availableToolsForState()` (`:498-517`) filters by phase (`isToolAvailableInPhase`) and `available`/`prerequisite`; none of the four tools declares either, and none is in `LIVESTOCK_ONLY_TOOLS`, so they are present from the opening state in M/A/E.
- **Handler.** `apply_certification.invoke` `registry/certification.ts:47-158`; `log_certification_record.invoke` `:170-204`; `get_certifications.invoke` `:217-284`; `reinstate_certification.invoke` `compliance.ts:909-1034`.
- **Engine mutation.** Enrollment builds `CertificationApplicationState` via `createCertificationApplication` (`certifications.ts:351-387`) and appends it; record logging increments `recordCount` via `recordCertificationPractice` (`:390-408`); reinstatement flips derived status via `reinstateCertification` (`:455-496`). The read tool mutates nothing.
- **Scheduler / Night caller.** None for discovery; the Night audit caller is traced in stage 7. No tool is scheduled by the work-order scheduler.
- **Persisted state + invariants.** `extendedSystems.certifications.applications` (`state/compliance-state.ts:28-30`); validated by `assertCertifications` (`state/invariants-extra.ts:672-704`) from the hub `assertStateInvariants` (`state/invariants.ts:89,142`) and on persisted reads (`persistence/snapshot-storage.ts:344`). IDs are unique by `assertCertifications:678-703`.
- **Observation / alert.** `get_certifications` publishes `availablePrograms` but omits audit terms (`registry/certification.ts:225-232`); observation credentials slice lists id/certificationId/status/recordCount with `enablingTool:'get_certifications'` (`engine/observe-views.ts:634-644`).
- **Ledger / NAV settlement.** Enrollment and reinstatement post `marketing` debit / `cash` credit through `postLedgerEntry` (`registry/certification.ts:110-125`, `compliance.ts:989-1005`); `ledger.ts#postLedgerEntry:132` rejects unbalanced entries. Neither read tool posts anything.
- **Exact source symbols.** `TOOL_REGISTRY:380`, `findTool:471`, `providerVisibleTools:520`, `exportToolSchemas:586`, `certificationToolEntries:37`, `reinstate_certification:903`, `loadCertificationCatalog:13`, `certificationsWithTransitional:123`, `ORGANIC_TRANSITIONAL_DEFINITION:23`.
- **Evidence class.** source-verified throughout; no runtime probe of provider discovery was performed.

## Gaps and fixes

`CA-05` (audit terms unexposed) and `CA-12` (inspector gap must be documented, not invented) in [findings-and-fixes.md](findings-and-fixes.md).
