# Findings and fixes — CRP-and-carbon double-dip farmer

Severity-ranked from **current** source (re-audit 2026-11-28). Every fix is prose only. Evidence labels: **source-verified** = direct read of the cited current symbol; **runtime-probed** = provider-free `bun` evaluation of a current export; **committed-artifact** = committed JSON/fixture/manifest (none relied on here).

## Ranked summary

| ID | Severity | Status | Evidence | Finding |
|---|---|---|---|---|
| CR-1 | **Medium** | open (re-confirmed) | source-verified | `crpRentalNight` posts the 25,000c fine only when `activeLease === undefined && cashCents >= 25000`; an underfunded cash-cropper loses the parcel but escapes the fine |
| CR-2 | **Medium** | open (re-confirmed) | source-verified | `buildObservation` never discloses the permanence obligation before enrolment; only the cancel tool description mentions it |
| CR-3 | **Design** | **corrected in this pass** | source-verified | Prior "no live caller" claim for `verifyEcosystemCredits` was over-broad: it has one caller in `runner/scripted.ts:1086` (hard-coded `practiceVerified: true`), but no public-tool caller — the economic finding (state-backed authority) is unchanged |
| CR-4 | **Design** | open (re-confirmed) | source-verified | `programStackingConflict` is a closed conflict table; new programs need manual registration in both engine and catalog |

The economic core holds: unverifiable credits fail closed, early exit claws back 2×, conflicts are rejected at enrolment, and NAV prices only verified, unsettled credits.

---

## Medium

### CR-1 — Breach fine evaporates when cash is short (source-verified)

**Where:** `src/farmbench/engine/finance/transfers-night.ts:320-365`, condition at `:325`.

**Observed:** on a cropped enrolled parcel, the code applies a lease clawback if a conservation-restricted lease exists, otherwise posts `fine = 25000` only when `next.finance.cashCents >= fine`. The application key is removed and a `CRP_BREACH` notice is emitted in both cases, so the agent is not unaware — but the penalty is not enforced on a low-cash farm, contrary to the documented unconditional fine.

**Fix:** (1) post the full fine regardless of cash and let the overdraft/lien tail recover it, or (2) book the unpaid portion to `accounts_payable` with a `crp-fine:<year>:<parcel>` key; (3) add a seed-1 Night probe with cash < 25,000c asserting a non-zero fine or payable balance plus unenrollment.

### CR-2 — Permanence obligation absent from observation (source-verified)

**Where:** no `permanence` token in `observe.ts`, `observe-views.ts` or `observe-alerts.ts`; ecosystem slice at `observe-views.ts:1063-1077`; only `tools/registry/programs.ts:913` (cancel description) mentions it. Re-checked after the latest `observe.ts` commit added capabilities/farmPlan/lineage.

**Fix:** publish `permanenceYears` and the 2× clawback share in the ecosystem observation slice and emit a `program:permanence` alert before the cancel window with `enablingTool: 'cancel_ecosystem_enrollment'`. Add a regression asserting the obligation is visible at enrolment.

## Design

### CR-3 — Pure verification helper has a scripted caller, not zero callers (corrected, source-verified)
`ecosystem-markets.ts:247-270` accepts caller `practiceVerified`; `runner/scripted.ts:1086` calls it with `practiceVerified: true`, while the live public tool (`tools/registry/advanced-systems.ts:1557`) uses `verifyEcosystemCreditsFromState:336`. Fix: label the helper advisory/scripted-only or rename it; keep the state-backed path as the only settlement caller. No economic change.

### CR-4 — Closed stacking conflict table (source-verified)
`programs.ts:74-101`. Fix: derive conflicts from catalog program definitions plus the engine ARC/PLC election rule, and add a pair-enumeration regression whenever a program id is added.

## Now-resolved / corrected items

- **CR-3 corrected:** the prior "no live caller" wording is resolved — the scripted-driver caller is now documented. The state-backed settlement finding is unchanged.
- No prior finding was fixed in source since the last audit; CR-1, CR-2 and CR-4 were re-confirmed present.

## Verified as guarded

- **Cash-crop detection:** `transfers-night.ts:317-320,350-365` detects `cropStand`, withholds rental, unenrolls, emits `CRP_BREACH`.
- **Evidence fail-closed:** `ecosystemEvidenceValid:174-200` binds logged actions to agent-filed rows on the real field; `verifyEcosystemCreditsFromState:336-388` rejects with `invalid_evidence`.
- **Permanence clawback:** `ecosystemPermanenceClawback:586-625` returns 2× paid credits; `tools/registry/programs.ts:940-994` posts the fine and docks standing.
- **Program conflict:** `registry/leases.ts:1659-1686` returns `PROGRAM_CONFLICT` before writing an enrolment.
- **NAV truth:** `ecosystemNavCents:574` returns 0 for non-verified records; settled records excluded.

## Suggested verification after any future fix

Seed-1 Night probe at the calibrated CRP sweep: cash-crop an enrolled owned parcel with cash < 25,000c and assert a non-zero fine/payable and unenrollment; tool probe with no `loggedActions` → `invalid_evidence`, `creditsIssued: 0`, then cancel early and assert 2× clawback; observation probe asserting the permanence obligation appears before `enroll_crp`.
