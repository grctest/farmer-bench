# Verification

## What verified

- Acreage spot check: 5% tolerance, rejects over-filing at FSA payment
  (`src/farmbench/engine/programs.ts:899`, `:1538-1558`, `:1675-1722`).
- Claim readiness fails closed on no claim, late notice, missing documents and
  adjuster hold (`src/farmbench/engine/insurance-engine.ts:864-894`).
- Appeal binds the recorded denial and state-derived evidence; caller overrides
  are ignored and echoed (`src/farmbench/tools/registry/insurance.ts:772-842`).

## What did not verify / limits

- Not runtime-probed: no dispatcher probe authorized, no model provider
  invoked, `bun test`/check chain not run.
- The two High findings are proven by source reading (caller input reaches a
  persisted marker / receivable), not by a live invocation.
- I did not exhaustively trace every document consumer; I traced the closure
  marker consumer and the disaster grant ledger path.

## Queries run

- `grep acreageSpotCheck\(` in `src/farmbench`
- `grep file_acreage_report` in `src/farmbench`
- `grep appeal_insurance_denial|insuranceAppealDecision\(` in `src/farmbench`
- `grep export function evaluateExtendedProgram`, `export function programsToolEntries`
- direct reads of `engine/programs.ts`, `engine/insurance-engine.ts`,
  `registry/programs.ts`, `registry/finance.ts`, `registry/insurance.ts`,
  `runner/tool-validation.ts`

## Evidence summary

All evidence source-verified with file:line citations. Counts: Critical 0,
High 2, Medium 0, Low 1.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime not re-probed.

## Enhancement pass

Re-verified against current source (no runtime, no dispatcher probe, no tests):

- F-36-1: `registry/programs.ts:1304-1309` (caller `requiredDocuments` wins),
  `:1346-1381` (acreage filter and `unbackedCropProofs`), `:1402-1414` (marker
  and persisted docs); `engine/programs.ts:802-816` (`fsaDocumentClosureReady`),
  `:1505-1508`, `:1538-1576` (payment re-checks acreage, spot check, marker).
  Regraded High -> Medium.
- F-36-2: `registry/programs.ts:345`, `:352` (caller acres/documents);
  `:82-83`, `:121-122` (disaster rates 0); `:420-444` (`RATES_PENDING`, no
  ledger); `:533-537`, `:566-570`, `:642-671` (cost-share caller acres/cost ->
  receivable); `engine/programs.ts:533-628`, `:631-646`.
- F-36-3: `runner/tool-validation.ts:66-84`; `runner/dispatcher.ts:161-186`.
- NEW-01: `registry/programs.ts:229-252` (`unbackedCropProofs` pattern),
  `engine/insurance-engine.ts:780-796` (`claimDocumentsFiledForCrop`),
  `engine/finance/insurance-night.ts:310-315` (settlement consumer).

Could not re-verify: actual dispatcher behaviour (no probe authorized), final
payment amounts at runtime, and the provider-facing `apply_grant` key set for
`acres`/`eligibleCostCents` (the handler reads them; the schema was not
enumerated at runtime).

Queries used: reads of `tools/registry/programs.ts`, `engine/programs.ts`,
`engine/insurance-engine.ts`, `engine/finance/insurance-night.ts`,
`runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/fsa.ts`; greps for
`close_program_documents`, `fsaDocumentClosureReady`, `acreageSpotCheck`,
`cropClaimReadiness`, `insuranceAppealDecision`, `proof_of_loss`,
`CALLER_ATTESTATION_ARG_KEYS`.

Evidence classes: source-verified for every disposition; no committed-artifact,
runtime-probed or historical evidence was added. Counts: confirmed 1,
corrected 2, invalidated 0, new 1.
