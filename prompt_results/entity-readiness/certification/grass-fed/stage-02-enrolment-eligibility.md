# Stage 2 - Enrolment and eligibility

Verdict: **Fully functional** (one Low: GF-06).

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `apply_certification` is registered once, phase M/A/E, with a hand-written schema | source-verified | `src/farmbench/tools/registry/certification.ts:77-101` |
| Unknown ids are refused specifically | source-verified | `certification.ts:110-119` (`UNKNOWN_CERTIFICATION`) |
| Duplicate enrolment is refused for any non-expired application | source-verified | `certification.ts:120-134` (`ALREADY_ENROLLED` with the existing application id) |
| Enrolment is state-gated on grazing/forage for `grass_fed` | source-verified | `src/farmbench/engine/certifications.ts:414-429`: `herd.housing === 'range'` OR a forage field OR a forage crop stand (`isForageCropId` on `marketCrop`) |
| Enrolment is also gated on commodity acreage of a covered crop | source-verified | `certifications.ts:391-403`, `:457-462` (`FIELD_PRACTICE_INELIGIBLE`, reason `certification requires acreage of an eligible crop`) |
| Caller `answers` are never consulted | source-verified | handler reads only `certification*`, `program`, `acres`, `confirm` (`certification.ts:101-150`); `answers` documented as ignored (`src/farmbench/tools/input-schema-fallbacks.ts:562-570`) |
| Unreachable multi-year transitions require explicit `confirm: true` | source-verified | `certification.ts:157-177` (`CONFIRM_REQUIRED`); `grass_fed` has 0 transition years so never hits it |
| The published fee is charged and dated status is recorded once | source-verified | `certification.ts:186-228`: cash check (`INSUFFICIENT_FUNDS`), `postLedgerEntry` debit `marketing` / credit `cash`, then append the application |
| A rejected application posts nothing | source-verified | every refusal returns `{ state, code }` before the ledger block at `:196-212` |
| Acres are validated against total field acres | source-verified | `certification.ts:135-150` (`VALIDATION_ERROR` when `acres > totalAcres`) |

## Complete trace

- **Public tool/action and schema**: `apply_certification`, `domain: certification`, `action: apply_certification`, `phase: 'M/A/E'` - `certification.ts:81-100`. Properties: `certification`, `certificationId`, `certification_id`, `program`, `acres` (exclusiveMinimum 0), `confirm`, `answers`, `notes`.
- **Registration/availability**: `src/farmbench/tools/registry.ts:173`; no state predicate.
- **Dispatch**: `validateToolArgs` enforces the schema (`src/farmbench/runner/tool-validation.ts`); `normalizeToolArgKeys` maps `certification_id` (documented in `lat.md/tool-plumbing.md:67`).
- **Handler**: `certification.ts:101-250`.
- **Engine mutation**: `createCertificationApplication` (`src/farmbench/engine/certifications.ts:791-827`) + `certificationPracticeReady` (`:387-464`) + `postLedgerEntry` (`src/farmbench/engine/ledger.ts`).
- **Scheduler/Night caller**: the fee posts synchronously; the application is later read by `auditCertificationsNight` (`certifications.ts:687`) from `src/farmbench/engine/finance/lending-night.ts:137`.
- **Persisted state**: `extendedSystems.certifications.applications[]` (`CertificationApplicationState`, `src/farmbench/engine/state/compliance-state.ts:19-36`); validated by `assertCertifications` (`invariants-extra.ts:884-940`).
- **Observation/alert**: `apply` result carries `applicationId`, `feeCents`, `transitionYears`, `daysRemaining`, `premiumPct`, `annualRecordRequirement`, `expectedRecords` (`certification.ts:230-248`); compliance readout `certification:<id>` rows (`src/farmbench/engine/compliance.ts:973-991`).
- **Ledger/NAV settlement**: marketing expense / cash at enrolment; NAV counts the fee back for certified applications (`src/farmbench/engine/scoring.ts:893-904`, GF-08).

## Findings

- **GF-06 (Low)**: `acres` may be up to total farm acres although the definition covers only six crops, and the fee scales with it. Exact fix: clamp or validate against the eligible crop acreage computed like `coveredCrops` in `certificationPracticeReady` (`certifications.ts:391-393`), or document that enrolment acres are a whole-farm fee basis.
