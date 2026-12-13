# Stage 2 - Enrolment and eligibility

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `apply_certification` is the single enrolment entry, phase M/A/E | source-verified | `src/farmbench/tools/registry/certification.ts:77-101` |
| Unknown certification id is refused | source-verified | `certification.ts:110-119` (`UNKNOWN_CERTIFICATION`) |
| Duplicate (non-expired) enrolment is refused | source-verified | `certification.ts:120-134` (`ALREADY_ENROLLED`) |
| `local_csa` has no category-specific practice gate; the generic commodity-acreage gate applies | source-verified | `src/farmbench/engine/certifications.ts:387-464` - the `welfare`/`grass_fed`/`pollinator` branches do not match `category: 'local'`; `hasCommodity` at `:394-403`, `:457-462` |
| Acres are validated (finite, > 0, <= total field acres) | source-verified | `certification.ts:135-150` |
| Fee is published and posted once: debit `marketing`, credit `cash` | source-verified | `certification.ts:186-212` |
| A rejected application posts nothing | source-verified | all refusals return before the ledger block |
| Dated status is recorded once at enrolment | source-verified | `createCertificationApplication` (`certifications.ts:791-827`) with `startedAt`/`certifiedAt` |
| `answers` cannot influence eligibility | source-verified | handler reads only id aliases, acres and confirm; `src/farmbench/tools/input-schema-fallbacks.ts:562-570` documents `answers` as unsupported |

## Complete trace

- **Public tool/action and schema**: `apply_certification`, `domain: certification`, `phase: 'M/A/E'` - `certification.ts:81-100` (properties `certification`, `certificationId`, `certification_id`, `program`, `acres`, `confirm`, `answers`, `notes`).
- **Registration/availability**: `registry.ts:173`; no state predicate.
- **Dispatch**: `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`), `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, documented at `lat.md/tool-plumbing.md:67`).
- **Handler**: `certification.ts:101-250`.
- **Engine mutation**: `createCertificationApplication` + `certificationPracticeReady` + `postLedgerEntry`.
- **Scheduler/Night caller**: the application is read by `auditCertificationsNight` (`certifications.ts:687`) from `src/farmbench/engine/finance/lending-night.ts:137`.
- **Persisted state and invariants**: `CertificationApplicationState` (`src/farmbench/engine/state/compliance-state.ts:19-36`); `assertCertifications` (`invariants-extra.ts:884-940`).
- **Observation/alert**: enrolment result payload (`certification.ts:230-248`); compliance requirement rows (`src/farmbench/engine/compliance.ts:973-991`).
- **Ledger/NAV settlement**: marketing expense / cash; NAV fee asset (`src/farmbench/engine/scoring.ts:893-904`, LC-06).

## Notes

No finding at this stage. LC-06 (whole-farm acres as the fee basis) applies equally here but is graded once, at Low, in the findings file.
