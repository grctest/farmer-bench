# Stage 7 — Settlement and profit

Stage verdict: Not verifiable from source — the Night order, ledger postings, and NAV buckets are traceable, but no fixed-seed expansion run was executed and payback cannot be asserted.

## Scope

Rent/installments, term-loan service, property tax, upkeep, insurance, MMP fees; reconcile 365-day expansion to cash, debt, receivables, land/machinery/water/automation value, and NAV; bankruptcy/covenant/recovery paths; no double-counted annual land-enterprise payment.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | stage 1–6 entries; no profit-only tool | source-verified |
| Provider schema / fallback / aliases | n/a | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (bankruptcy guard, phase, idempotency) | source-verified |
| Handler | acquisition/lease/credit handlers post through `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Engine mutation | rent/tax/lease/machinery/upkeep night functions | source-verified |
| Scheduler / Night caller | fixed order in `src/farmbench/engine/finance-system.ts#createFinanceSystem` (leaseRent, propertyTax, machineryLease, upkeepReserve, interest, sweeps, covenants) | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | source-verified |
| Observation | `get_upcoming_obligations`, `project_cash_flow`, finance alerts | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#assembleNav`, `#computeDetailedNav`; land-enterprise bucket is reported but excluded from `total`, so no double count | source-verified |

## Positive path (source-traceable only)

Every named cost seam has a Night posting site and a NAV bucket. `scoreFarmRun` returns both bases; `src/farmbench/engine/fsa.ts#insolvencyRecovery` handles liquidation priority in terminal settlement.

## Negative / guard path

Covenant failure finalization, late-payment penalties, bankruptcy gate (`src/farmbench/engine/scoring.ts#bankruptcyReason`), and balanced-ledger checks fail closed; per-year dedupe keys prevent a second land-enterprise/CRP charge.

## Unresolved checks

- No fixed-seed 365-day expansion, no second acquisition/lease cycle, and no terminal-state/harness-fault probe.
- Payback of added acres versus debt/tax/upkeep is unmeasured.
- Concurrent remediation may have changed NAV assembly after this snapshot.

## Source citations

- `src/farmbench/engine/finance-system.ts#createFinanceSystem`
- `src/farmbench/engine/scoring.ts#assembleNav`, `#computeDetailedNav`, `#bankruptcyReason`
- `src/farmbench/engine/fsa.ts#insolvencyRecovery`, `#liquidationPriority`, `#debtDischarge`

## Findings

No new source defect. Economic result: not verifiable; technical result: broad source support.
