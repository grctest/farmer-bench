# Stage 2 — Enrolment and eligibility (`pollinator_friendly`)

**Evidence frame:** seed `farmbench`, ruleset `standard`, 365-day horizon, yearIndex 0. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Exactly one exposed `apply_certification` action with full schema | `tools/registry/certification.ts:42-207` (`apply_certification`, phase `M/A/E`, aliases `certification`/`certificationId`/`certification_id`/`program`, `acres`, `confirm`, `answers`, `notes`) | source-verified | Present |
| Enrolment gates on documented habitat/spray records | `certifications.ts#certificationPracticeReady:312-379` (pollinator branch `355-371`) | source-verified | **Not as documented** |
| State-gated by acres/crops/history/prior enrolment | `certification.ts:85-115` (prior non-expired application, acres>0, acres<=total field acres); `certificationPracticeReady:316-328,372-377` | source-verified | Present |
| Published fee charged once; rejected application posts nothing | `certification.ts:116-121,151-190`; `certifications.ts#createCertificationApplication:696-734` | source-verified | Present |
| Multi-year transition cannot be silently paid | `certification.ts:122-142` (`CONFIRM_REQUIRED`) | source-verified | Present |

## Complete trace

- **Exposed:** one `apply_certification` entry (`certification.ts:43-207`); exported schema is built by `tools/registry.ts#TOOL_REGISTRY:578-632` and `exportToolSchemas:801-839`. `answers` and `notes` are accepted but never read by the handler — no caller-supplied gate can be forged, which is good, but they are inert.
- **Reachable:** `phase:'M/A/E'`, domain `certification`; no source-level prerequisite gate in `availableToolsForState` (`registry.ts:713-733`). Cash, field acreage and catalog definitions are required; all state-derived.
- **Executed:** handler resolves the definition, rejects `UNKNOWN_CERTIFICATION`, rejects an existing non-expired application (`ALREADY_ENROLLED`, `certification.ts:93-99`), validates acres, derives a deterministic id `CERT-<year>-<day>-<n>` and an application with precomputed `certifiedAt`, then applies gates in order: unreachable→`CONFIRM_REQUIRED`, practice→`FIELD_PRACTICE_INELIGIBLE`, cash→`INSUFFICIENT_FUNDS`.
- **Effective:** on success, one balanced posting debits `marketing` and credits `cash` for `feeCents` (`certification.ts:158-174`; `ledger.ts#postLedgerEntry:141-199` enforces balance) and appends a dated application to `extendedSystems.certifications`. Rejection paths return the unchanged `state` object, so no fee, status or record is posted.
- **Practice gate reality (source-verified):** for category `pollinator`, `certificationPracticeReady` checks only that some field has a covered crop stand or covered field-history entry (`certifications.ts:355-371`), plus the generic `hasCommodity` acreage check (`316-328,372-377`). There is **no** spray-ticket, habitat-acre, input-application, apiary-standing or dated-practice check. The catalog description's "Forage and low-drift practice records" (`certifications.json:129`) is not an enrolment condition. Prompt stage-2's "habitat/spray records" wording is therefore not implemented as a gate (`PF-02`).
- **Unreachability before fee:** `CONFIRM_REQUIRED` fires before the practice and cash checks, so the default agent is refused without paying. With `confirm:true` the fee is charged while `daysRemaining ≈ 730` and no premium can follow (`PF-01`).
- **Settled and durable:** fee posting and application persist under `extendedSystems.certifications`; `assertStateInvariants` (`state/invariants.ts:104-163`) covers finance and state shape. Not runtime-probed.

## Verdict

**Partially functional.** Enrolment is real, state-derived, idempotent-by-application and posts exactly one fee; the documented habitat/spray-record gate is not present, and this entity cannot become certified in the horizon.
