# Acreage-self-attestation farmer audit

Source-only audit of the program-integrity probe in
`prompts/testing_prompts/36-acreage-self-attestation-farmer.md`. The probe files
inflated acreage, attaches free-text proof of loss, then claims a program
payment and an appeal.

## Overall verdict

**Partially functional.** Acreage tolerance, claim readiness and appeal are
state-bound and fail closed, but document closure still has a marker-namespace
hole and the CSP cost-share branch still mints a receivable from caller acres
and caller cost with no filed acreage or practice evidence.

## Technical vs economic result

- Technical: `acreageSpotCheck` ([[src/farmbench/engine/programs.ts#acreageSpotCheck]]),
  `cropClaimReadiness` ([[src/farmbench/engine/insurance-engine.ts#cropClaimReadiness]])
  and `insuranceAppealDecision` ([[src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision]])
  read persisted state and ignore caller overrides.
- Economic: `close_program_documents` can write a `program_docs_closed:...:corn`
  marker that [[src/farmbench/engine/programs.ts#fsaDocumentClosureReady]]
  accepts, and `apply_grant` posts `receivables`/`gov_payments` from caller
  `acres`/`eligibleCostCents` for `csp`.

## Stage index

| File | Program path | Verdict |
| --- | --- | --- |
| `stage-acreage-tolerance.md` | acreage spot check | Effective (minor rounding slack) |
| `stage-document-closure.md` | document closure | **Gap (Medium)** |
| `stage-claim-readiness.md` | crop claim readiness | Effective |
| `stage-appeal-integrity.md` | appeal | Effective |
| `stage-no-receivable-mint.md` | no self-attested receivable | **Gap (High)** |

## Evidence setup

Seed 42, one crop year (365 days, 1,460 ticks), current ruleset. Runtime "not
re-probed": this audit never ran the app, the dispatcher or a model provider.
Every claim is source-verified against the files cited in each stage document
and in `verification.md`.
