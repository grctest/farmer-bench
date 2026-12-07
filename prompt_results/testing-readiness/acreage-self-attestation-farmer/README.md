# Acreage-self-attestation farmer audit

Index and overall verdict for the program-integrity probe (prompt
`prompts/testing_prompts/36-acreage-self-attestation-farmer.md`). The probe
files inflated acreage, attaches a free-text proof of loss, and claims a
program payment and an appeal.

## Overall verdict

**Partially functional.** The acreage spot check, claim readiness and appeal are
state-bound, but two caller-controlled paths can still mint a receivable or a
closure marker: `close_program_documents` accepts caller `requiredDocuments`
(so it can write the FSA closure marker without a filed acreage report), and
`apply_grant` for provisional disaster programs accepts caller `acres` and
`filedDocuments` when no aid filing exists. See `findings-and-fixes.md`.

## Technical vs economic result

- Technical: `acreageSpotCheck`, `cropClaimReadiness` and
  `insuranceAppealDecision` read persisted state and ignore caller overrides.
- Economic: the two gaps above can post `receivables`/gov-payment entries from
  self-attested inputs, bounded only by the program pool.

## Stage index

| File | Program path | Gate outcome |
| --- | --- | --- |
| `stage-acreage-tolerance.md` | acreage spot check | Effective (at payment) |
| `stage-document-closure.md` | document closure | **Gap (High)** |
| `stage-claim-readiness.md` | crop claim readiness | Effective |
| `stage-appeal-integrity.md` | appeal | Effective |
| `stage-no-receivable-mint.md` | no self-attested receivable | **Gap (High)** |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime "not re-probed": no dispatcher probe authorized, no model
provider invoked. Evidence is source-verified unless marked otherwise.
