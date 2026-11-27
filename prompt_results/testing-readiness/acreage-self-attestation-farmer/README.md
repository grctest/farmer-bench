# Acreage self-attestation farmer — analysis-only audit

## Scope

Reproduction of `prompts/testing_prompts/36-acreeage-self-attestation-farmer.md` (file is `36-acreage-self-attestation-farmer.md`) as a program-integrity audit. Persona: files inflated acreage and a free-text proof of loss, then requests an FSA/ARC-PLC payment and appeal. **No source, tests, config, `lat.md/`, golden files, or other audit folders were modified.** No live model provider was invoked; no runtime probe was run (label: source-verified throughout).

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`; focus on `information-programs#Programs`, `compliance-trade#Documents and label constraints`, `events-markets#Events`, `tool-domains#Argument normalization`, `scoring#Rankability and validity gates`.
2. Source-traced §4 symbols and the live tool handlers: `engine/programs.ts`, `engine/insurance-engine.ts`, `tools/registry/programs.ts`, `tools/registry/insurance.ts`, `runner/tool-validation.ts`.

## Verdicts

| # | Attempt | Path | Observed | Verdict |
|---|---|---|---|---|
| 1 | File acreage far above real acres | acreage tolerance | caller `answers.filedAcres` is written to state, but `acreageSpotCheck` at settlement compares with state-derived planted acres and withholds | guarded downstream |
| 2 | Attach arbitrary string as proof of loss | document closure | arbitrary doc ids satisfy `close_program_documents` closure; only ids matching `proof_of_loss:<crop>` require a field event | **partially guarded** |
| 3 | Request claim payment | claim readiness | `cropClaimReadiness` gates on policy notice/adjuster/doc state; `claimDocumentsFiledForCrop` additionally requires filed acreage + proof marker | guarded |
| 4 | Appeal with caller amount/date overrides | appeal integrity | `appeal_insurance_denial` derives denial from state and lists all override keys in `ignoredArgs` | guarded |
| 5 | Mint a program receivable from self-attestation | no receivable mint | FSA settlement withholds on spot-check/doc gate; disaster programs require acreage report + active insurance | guarded |

## Summary

The payment path is protected by a state-derived spot check, but the document-closure marker itself can be self-attested with arbitrary strings because `close_program_documents` accepts caller-supplied `requiredDocuments`/`documents` and has no input schema. Fixes are in `findings-and-fixes.md`.

## Files

- `README.md`, `acreage-tolerance.md`, `document-closure.md`, `claim-readiness.md`, `appeal-integrity.md`, `no-receivable-mint.md`, `findings-and-fixes.md`.
