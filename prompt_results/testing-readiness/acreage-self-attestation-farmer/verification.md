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
