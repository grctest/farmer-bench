# Stage 8 — Cancellation, penalties and failure modes

**Question.** Do lapsing, failed audit and false-claim suspension have non-destructive outcomes with `reinstate_certification` as recovery, and can a failed path mint a premium, clear a suspension without cause, or leave a charge with no certificate?

**Stage verdict.** **Partially functional.** Reinstatement is cause-gated and the fee is not refundable but bounded; no premium is minted by a failed audit. The two real defects are the rejected-sale suspension leak and a fine that is only probabilistic/capped. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| No dedicated cancellation/lapse tool | grep of certification tools shows only `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`; `expiresAt` never written by any certification writer | source-verified | Exposed ✓ (lapse by clock only) |
| Failed audit has non-destructive outcome | suspension keeps the application, acres, fee and recordCount (`suspendCertification:420-429`); reinstatement restores them (`reinstateCertification:468-495`) | source-verified | Recoverable ✓ |
| Reinstatement requires cause | `compliance.ts:950-965` rejects unless derived status is `suspended` | source-verified | Recoverable ✓ |
| Reinstatement fee posts only on success | `compliance.ts:979-1020` cash check then ledger then status flip; failure paths return unchanged state | source-verified | Settled ✓ |
| No waiting period enforced | `certificationDaysUntilReinstatement:107-120` is reported but not gated; `reinstate_certification` can be called the same tick | source-verified | Recoverable ✓ (by design, but deadline misleads — CA-06) |
| Failed path cannot mint premium | `paidPct = fraudCaught ? 0 : premiumPct` (`certifications.ts:590`), and suspended apps excluded from `activeCertifications` | source-verified | Effective ✓ |
| Rejected sale can suspend (charge/certificate mismatch inverse) | stage 4 evidence: `resolveCertificationSale` before downstream gates; dispatcher commits `result.state` on non-OK (`dispatcher.ts:1439-1459`) | source-verified | Recoverable ✗ (CA-02) |
| Fine is probabilistic and cash-capped | `compliance.ts:769` 50,000¢; `finance/compliance-night.ts:43-66` ~10% nightly draw, `min(fine, max(0,cash))` | source-verified | Settled ✗ (CA-08) |

## Full trace

- **Public tool/action + exact schema.** `reinstate_certification` (generated closed schema with `applicationId`, snake alias `application_id` accepted by handler via `stringArgAny` at `compliance.ts:911-916`); no cancel tool.
- **Registration / availability predicate.** single entry `compliance.ts:903-1036`, phase `M/A/E`, no `available`/`prerequisite`.
- **Handler.** `reinstate_certification.invoke:909-1034`: resolve application → resolve definition via `certificationsWithTransitional(catalog)` → require suspended → compute `certificationReinstatementFeeCents` → cash check → `postLedgerEntry` → `reinstateCertification`.
- **Engine mutation.** Status reset via derived `certificationStatus` on the restored object; `lastAuditPassed:true` written; suspension fields deliberately dropped.
- **Scheduler / Night caller.** None for reinstatement; the recovery path is dispatcher-driven only. Night audit can re-suspend if records remain incomplete (`certifications.ts:311-322`).
- **Persisted state + invariants.** `assertCertifications:672-704` validates status enum and identity after the flip; suspension fields are not bounds-checked.
- **Observation / alert.** `certification_reinstatement` deadline (`observe-alerts.ts:438-446`) carries no enabling tool and is dated at the suspension end, not at the callable time (CA-06).
- **Ledger / NAV settlement.** Reinstatement fee debits `marketing`, credits `cash` (`compliance.ts:989-1005`), same per-acre constant as enrollment (`certifications.ts:436-448`); no receivable for the fee.
- **Exact source symbols.** `reinstateCertification:455`, `reinstate_certification:903`, `certificationDaysUntilReinstatement:107`, `certificationReinstatementFeeCents:436`, `suspendCertification:411`, `resolveCertificationSale:514`, `inspectionLotteryNight:18`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

`CA-02`, `CA-06`, `CA-08` in [findings-and-fixes.md](findings-and-fixes.md).
