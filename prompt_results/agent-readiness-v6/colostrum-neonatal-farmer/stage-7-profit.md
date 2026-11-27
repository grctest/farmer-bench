# Stage 7: Profit — colostrum-neonatal-farmer

## Stage verdict

Not verifiable (source-only).

## Scope

Comparing timely, missed, poisoned and unassisted births through surviving productive head, treatment cost, withdrawals, cash and NAV.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Treatment costs | Assisted births/copper poisoning post fees via the treatment path | source-verified |
| Colostrum cost | No ledger or replacer consumption on `give_colostrum` (**CN-D**) | source-verified |
| Benefit channel | Survival and weaned head reach sale lots and NAV | source-verified |
| Sale gates | Withdrawals block treated products at specific outlets | source-verified |
| Ledger / NAV | `postLedgerEntry`, `scoreFarmRun`, `computeNav` are posting/valuation authorities | source-verified |
| Persona counterfactual | No timely-vs-missed colostrum lens is published; reference baseline is dated and seed 1 unprofitable | committed-artifact |
| Seed/ruleset/horizon | Intended seed 1, `standard` herd detail, 365 days; no run performed | source-verified |

## Positive path (proposed, not run)

A paired timely-vs-missed lens would show higher surviving weaned head and NAV net of treatment costs.

## Negative / guard path

A poisoned or unassisted birth arm should show head loss and withdrawal blocks. No arm was measured.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual

## Evidence labels

**source-verified** wiring; **committed-artifact** baseline. No **runtime-probed** claim and no profitability conclusion.
