# Stage 7: Profit — food-safety traceability farmer

## Stage verdict

Not verifiable (source-only); technical support partial.

## Scope

Reconciliation of rejected/completed sales, fines, inventory removal, receivables, cash and NAV across clean and blocked cycles.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No profit tool; terminal scoring only | source-verified |
| Dispatcher validation | No fixed-seed persona run executed | source-verified |
| Engine mutation | Residue fine 30,000 cents; lab fee 1,500 cents; withdrawal blocks preserve inventory | source-verified |
| Scheduler / Night caller | Night delivery/processing settlement once per due item (`market-system.ts`) | source-verified |
| Persisted state / invariants | `assertStateInvariants`, `assertOperationsLogState`, ledger balance checks | source-verified |
| Ledger / NAV / scoring | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `#cleanAuditCreditCents` | source-verified |

## Positive path (source-derived, not probed)

Avoiding residue fines and sale rejections preserves sale cash, grade and NAV; clean-audit credit adds a scored reward. This is a mechanism, not a measured return.

## Negative / guard path (source-derived)

A blocked sale leaves inventory unsold (no cash), and a failed test posts the fine once; the species-wide withdrawal fallback can add avoidable blocks (H-37-1).

## Exact source citations

- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#cleanAuditCreditCents`
- `docs/reference/scripted-year-baseline.json` — **committed-artifact**, scripted driver only

## Evidence labels

**source-verified** and **committed-artifact**; no **runtime-probed** result. Economics **not verifiable**.

## Stage-specific findings

- **E-37-1 (economic, not verifiable):** no seed/ruleset/scenario was executed; persona profitability remains unmeasured.
