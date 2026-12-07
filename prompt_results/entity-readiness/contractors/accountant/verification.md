# Verification - accountant

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.accountant` (20,000c, 5 days, 0.88, 0.02, no conflict); shared caps, brief rules, staleness and second opinion.
- `src/farmbench/engine/tax.ts` and `src/farmbench/tools/registry/finance-tax.ts` were read in earlier passes (`validateTaxElection`, `stateDerivedTaxPosition`, filing window, prepayment, period close, statements).

## Not verified

- That accountant advice is specific to tax elections rather than generic prose.
- Any economic outcome (no probe).
