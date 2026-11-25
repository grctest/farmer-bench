# Stage 7: Solvency — liquidity-manager-farmer

## Stage verdict

Not verifiable (technical trust gaps open; economics unmeasured — source-verified wiring only)

## Scope

Whether disciplined borrowing and repayment keep the farm solvent and profitable over a 365-day year; repeat a tight-window cycle and verify terminal ledger, both NAV bases, liabilities, bankruptcy classification and invariants.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Full finance/credit/lender/observation tool set (all single entries) | source-verified |
| Provider schema / fallback / aliases | Schemas and fallback keys cover published args; dry_run advertised only for supported finance tools | source-verified |
| Dispatcher validation | Dispatcher idempotency, bankruptcy gate `isTerminatedCallBlocked`, phase locks and typed rejections apply throughout | source-verified |
| Handler | Handlers at stages 1-6 reach real debt/ledger state with the trust gaps noted above | source-verified |
| Engine mutation | Cash, debt, receivables and liabilities post through `postLedgerEntry`; `computeNav` and `scoreFarmRun` consume persisted truth | source-verified |
| Scheduler / Night caller | Night finance order is fixed by `createFinanceSystem`; `covenantsNight` can finalize payment-failure bankruptcy | source-verified |
| Persisted state / invariants | `assertStateInvariants`, ledger balance and unique ids/loan ids hold on persisted reads | source-verified |
| Observation / alert | `buildObservation` publishes terminal cash/debt and bankruptcy-driven basis switch | source-verified |
| Ledger / NAV / scoring | `scoreFarmRun` returns both bases and `bankruptcyReason` is authoritative for terminal classification | source-verified |

## Positive path

A second tight-window cycle can draw, repay and refinance through the same tools and reach terminal state with a balanced ledger and a reconciled dual-basis NAV in the score breakdown.

## Negative / guard path

The caller-trusted collateral/lien/denial seams mean a disciplined persona can be undercut by a loan path that mints capacity; no runtime run establishes that disciplined borrowing actually stays solvent and profitable.

## Exact source citations

- src/farmbench/engine/scoring.ts#scoreFarmRun#bankruptcyReason
- src/farmbench/engine/ledger.ts#assertLedgerBalanced
- src/farmbench/engine/state/invariants.ts#assertStateInvariants
- docs/reference/scripted-year-baseline.json

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **C-34-1 (Critical)** — Borrowing-base mint undermines solvency integrity.
- **M-34-5 (Medium)** — Forced-liquidation basis not observable to the agent.
