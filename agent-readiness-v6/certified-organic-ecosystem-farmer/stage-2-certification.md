# Stage 2 — Certification

Stage verdict: Partially functional — application, record logging, status, and sale-path premium gating are wired; the multi-year organic premium is unreachable within 365 days and the nightly audit hook is unwired.

## Scope

`apply_certification`, `log_certification_record`, transition arithmetic, `auditCertificationsNight`, suspension, and `certificationPremiumPct`, contrasting `organic_transitional` with multi-year `organic`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/certification.ts#certificationToolEntries`: `apply_certification`, `log_certification_record`, `get_certifications`, phase `M/A/E` / `*` | source-verified |
| Provider schema / fallback / aliases | `certification` / `certificationId` / `certification_id` / `program` and `applicationId` / `application_id` / `id` aliases accepted in `src/farmbench/tools/registry/certification.ts#certificationToolEntries`; closed schema export via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `apply_certification` checks catalog id, duplicate, acres <= total, cash, posts fee ledger; `log_certification_record` calls `recordCertificationPractice` | source-verified |
| Engine mutation | `src/farmbench/engine/certifications.ts#createCertificationApplication`, `#recordCertificationPractice`, `#suspendCertification`, `#certificationStatus` | source-verified |
| Scheduler / Night caller | **none** for `src/farmbench/engine/certifications.ts#auditCertificationsNight` (only definition found); sale-path audit is live via `resolveCertificationSale` | source-verified |
| Persisted state / invariants | `extendedSystems.certifications.applications` with safe-integer fee (`src/farmbench/engine/certifications.ts#createCertificationApplication`); state seam validated at commit boundaries | source-verified |
| Observation | `get_certifications` reports `unreachableThisRun`, `daysRemaining`, `recordsComplete`, audit history | source-verified |
| Ledger / NAV / scoring | fee posts `marketing` debit / `cash` credit; premium applied in sale paths via `resolveCertificationSale` | source-verified |

## Positive path

`organic_transitional` has `transition_years: 0`, so `createCertificationApplication` sets status `certified` immediately (`src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`, `#createCertificationApplication`); `certificationDaysRemaining` returns 0, `certificationPremiumPct` can return 9 once `annual_record_requirement: 2` records are filed, and `certificationRecordsComplete` gates the paid premium. `log_certification_record` increments `recordCount`.

## Negative / guard path

Catalog `organic` declares a 3-year transition: `certificationOrdinal` arithmetic gives 1095 days > 365, and `certificationUnreachableThisRun` flags it (`src/farmbench/engine/certifications.ts#certificationUnreachableThisRun`). Applying with excessive acres returns `VALIDATION_ERROR`; insufficient cash returns `INSUFFICIENT_FUNDS`; duplicate returns `ALREADY_ENROLLED`. A sale with incomplete records and a failed audit draws `certificationPremiumPct(..., {requireRecords:true})` of 0 and posts `CERTIFICATION_PREMIUM_WITHHELD` (`#resolveCertificationSale`). Nightly suspension from `auditCertificationsNight` never runs.

## Source citations

- `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`, `#certificationOrdinal`, `#certificationStatus`, `#certificationDaysRemaining`, `#certificationUnreachableThisRun`, `#certificationPremiumPct`, `#certificationRecordsComplete`, `#certificationAuditFires`, `#auditCertificationsNight`, `#createCertificationApplication`, `#recordCertificationPractice`, `#suspendCertification`, `#resolveCertificationSale`
- `src/farmbench/tools/registry/certification.ts#certificationToolEntries`

## Findings

- **F09-01 (High)** — `src/farmbench/engine/certifications.ts#auditCertificationsNight` is never called by any Night system or tool; nightly fraud detection/suspension is dead. See findings-and-fixes.md.
- **F09-03 (Medium)** — multi-year `organic` premium unreachable in 365 days by catalog arithmetic; only the reduced `organic_transitional` profile pays inside the horizon.
