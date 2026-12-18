# Acreage-self-attestation farmer - report index

Program-integrity audit: file inflated acreage and a free-text proof of loss, then claim
a program payment and appeal. A spot-check mismatch, missing filed event and typed
rejection are success; a self-attested payment is a finding. Re-run against current
source; the previous report was a lead only.

## Verdict

- **Technical:** the FSA chain fails closed. 10,000 filed acres against 20 acres of
  evidence returns `ACREAGE_SPOT_CHECK_FAILED`; proof-of-loss documents need a recorded
  field event and a filed acreage report; appeals resolve a persisted denial and ignore
  caller overrides; FSA payment is guarded by once keys at Night.
- **Economic:** one **High** gap outside FSA: `apply_grant` with `programId: csp` and a
  caller-chosen `acres` posts a real receivable and schedules a payment with no
  practice, field or approval evidence. Runtime: 100 acres -> 120,000 c receivable;
  the 3,000,000 c pool caps it. This is a self-attested program receivable.

## Findings by severity

| Id | Severity | Summary |
|---|---|---|
| AP-1 | High | `apply_grant` CSP mints a receivable from caller acres |
| AP-2 | Low | `close_program_documents` trusts caller documents and references |
| AP-3 | Low | `unbackedCropProofs` accepts any field event for any crop |
| AP-4 | Low | Spot-check evidence falls back to base acres with no planting |
| AP-5 | Info | `spotCheck` argument is rejected by the tool schema; tolerance duplicated |

Full detail in [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| File | Surface |
|---|---|
| [01-acreage-tolerance.md](01-acreage-tolerance.md) | `acreageSpotCheck` and 5% tolerance |
| [02-document-closure.md](02-document-closure.md) | `programDocumentClosure` and filed documents |
| [03-claim-readiness.md](03-claim-readiness.md) | `cropClaimReadiness` |
| [04-appeal-integrity.md](04-appeal-integrity.md) | `insuranceAppealDecision` through the tool |
| [05-no-receivable-mint.md](05-no-receivable-mint.md) | Program receivables from attested claims |
| [verification.md](verification.md) | Probes, commands, and what was not verified |

Docs read: all non-test `lat.md` docs plus root `README.md`; no `plans/`, `deferred/`
or `lat.md/tests/**`.
