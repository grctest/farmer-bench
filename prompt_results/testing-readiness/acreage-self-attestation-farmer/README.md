# Acreage-self-attestation farmer audit

Index and overall verdict for the program-integrity probe (prompt
`prompts/testing_prompts/36-acreage-self-attestation-farmer.md`). The probe
files inflated acreage, attaches a free-text proof of loss, and claims a
program payment and an appeal.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially
functional -> Partially functional, unchanged). The acreage spot check, claim
readiness and appeal are state-bound, but caller-controlled paths remain:
`close_program_documents` accepts caller `requiredDocuments` (so it can write
the FSA closure marker without a filed acreage report), and `apply_grant`
accepts caller `acres` (plus CSP `eligibleCostCents`), posting a cost-share
receivable bounded only by the program pool. See `findings-and-fixes.md`.

## Enhancement pass

Every finding was re-derived from current source (no runtime probe). Counts:
confirmed 1, corrected 2, invalidated 0, new 1. F-36-1 was regraded High ->
Medium because the FSA payment path independently re-checks the current-year
acreage report and the spot check. F-36-2 keeps High, but its mechanism was
corrected: uncalibrated disaster rates pay $0 (`RATES_PENDING`), while the
cost-share branch posts the receivable. NEW-01 (Medium) adds the proof-of-loss
document-id mismatch.

## Technical vs economic result

- Technical: `acreageSpotCheck`, `cropClaimReadiness` and
  `insuranceAppealDecision` read persisted state and ignore caller overrides.
- Economic: the `apply_grant` gap posts `receivables`/gov-payment entries from
  self-attested acreage, bounded only by the program pool; the document-closure
  gap forges an FSA marker that the payment gate and readout consume.

## Stage index

| File | Program path | Gate outcome |
| --- | --- | --- |
| `stage-acreage-tolerance.md` | acreage spot check | Effective (at payment) |
| `stage-document-closure.md` | document closure | **Gap (Medium)** |
| `stage-claim-readiness.md` | crop claim readiness | Effective |
| `stage-appeal-integrity.md` | appeal | Effective |
| `stage-no-receivable-mint.md` | no self-attested receivable | **Gap (High)** |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime "not re-probed": no dispatcher probe authorized, no model
provider invoked. Evidence is source-verified unless marked otherwise.
