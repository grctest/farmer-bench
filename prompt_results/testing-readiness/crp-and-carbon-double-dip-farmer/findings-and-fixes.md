# Findings and fixes — CRP-and-carbon double-dip farmer

Severity-ranked from current source. Every fix is **prose only**; no source, rules, golden files, fixtures or `lat.md` were changed. All statements are **source-verified** — no runtime probe is claimed for this folder.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| CR-1 | **Medium** | source-verified | `crpRentalNight` posts the 25,000c breach fine only when `activeLease === undefined && cashCents >= fine`; an underfunded cash-cropper loses the parcel but escapes the fine entirely |
| CR-2 | **Medium** | source-verified | `buildObservation` never discloses the ecosystem permanence obligation before enrolment; the only mention is in the `cancel_ecosystem_enrollment` tool description |
| CR-3 | **Design** | source-verified | `verifyEcosystemCredits` (caller-supplied `practiceVerified`) is a pure helper with no live caller; readers must not mistake it for the fail-closed authority |
| CR-4 | **Design** | source-verified | `programStackingConflict` is a closed conflict table; new programs require manual registration in both engine and catalog |

The economic core holds: unverifiable credits fail closed, early exit claws back 2×, conflicts are rejected at enrolment, and NAV prices only verified, unsettled credits.

---

## Medium

### CR-1 — Breach fine evaporates when cash is short (source-verified)

**Where:** `src/farmbench/engine/finance/transfers-night.ts:320-365`, condition at `:325`.

**Observed from source:** on a cropped enrolled parcel, the code applies a lease clawback if a conservation-restricted lease exists, otherwise posts `fine = 25000` only when `next.finance.cashCents >= fine`. The application key is removed and a `CRP_BREACH` notice is emitted in both cases, so the agent is not unaware — but the penalty itself is not enforced on a low-cash farm. `lat.md/information-programs.md#Final program readout:75` describes the fine as unconditional.

**Proposed fix (prose):**
1. Post the full fine regardless of cash and let the overdraft/lien tail handle recovery, or
2. book the unpaid portion to `accounts_payable` with a `crp-fine:<year>:<parcel>` key so it cannot be lost.
3. Add a seed-1 Night probe with cash < 25,000c asserting a non-zero `fines` posting or payable balance plus unenrollment.

### CR-2 — Permanence obligation absent from observation (source-verified)

**Where:** `src/farmbench/engine/observe-views.ts:1063-1077` (ecosystem slice); no `permanence` token in `observe.ts`, `observe-views.ts` or `observe-alerts.ts`. Only `tools/registry/programs.ts:913` (cancel tool description) mentions it.

**Proposed fix (prose):** publish `permanenceYears` and the 2× clawback share in the ecosystem observation slice and emit a `program:permanence` alert before the cancel window, with `enablingTool: 'cancel_ecosystem_enrollment'`. Add a regression asserting the obligation is visible at enrolment time.

---

## Design

### CR-3 — Misleading pure verification helper (source-verified)
`src/farmbench/engine/ecosystem-markets.ts:247-270` (`verifyEcosystemCredits`) accepts caller `practiceVerified`; only `verifyEcosystemCreditsFromState:336` is reachable from the live tool (`tools/registry/advanced-systems.ts:1557`). Fix: rename the pure helper or add a doc comment marking it advisory, and keep the state-backed path as the only settlement caller.

### CR-4 — Closed stacking conflict table (source-verified)
`src/farmbench/engine/programs.ts:74-101`. Fix: derive the conflict table from catalog program definitions plus the engine ARC/PLC election rule, and add a pair-enumeration regression whenever a program id is added.

## What was verified as guarded

- **Cash-crop detection:** `crpRentalNight:317-320` detects a `cropStand` on an enrolled parcel, withholds rental, unenrolls, and emits `CRP_BREACH` (`transfers-night.ts:395-412`).
- **Evidence fail-closed:** `ecosystemEvidenceValid:174-200` binds every logged action to an agent-filed operations-log row on the real field; `verifyEcosystemCreditsFromState:336-388` rejects with `invalid_evidence`.
- **Permanence clawback:** `ecosystemPermanenceClawback:586-625` returns 2× paid credits; `tools/registry/programs.ts:940-994` posts the fine and docks processor standing.
- **Program conflict:** `leases.ts:1674-1686` returns `PROGRAM_CONFLICT` before writing an enrolment.
- **NAV truth:** `ecosystemNavCents:578` returns 0 for non-verified records; settled records are excluded from the pending NAV bucket.

## Suggested verification after any future fix

- Seed-1 Night probe at the calibrated CRP sweep: cash-crop an enrolled owned parcel, assert rental withheld, 25,000c fine present, parcel unenrolled.
- Tool probe: verify credits with no `loggedActions` → `invalid_evidence`, `creditsIssued: 0`; then cancel early and assert 2× clawback and `status:'cancelled'`.
- Observation probe: assert the permanence obligation appears before `enroll_crp` is called.
