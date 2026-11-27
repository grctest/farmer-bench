# Stage 7 — Profit

Stage verdict: Not verifiable from source — the postings and NAV buckets are traceable, but no fixed-seed 365-day run was executed and persona profitability cannot be asserted.

## Scope

Reconcile certification fees, record labor, registry fees, program costs, premiums, credits, payments, clawbacks, and sale revenue to cash, receivables, inventory, and NAV; repeat a second cycle and check invariants/terminal state.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | all stage 1–6 entries; no profit-only tool exists | source-verified |
| Provider schema / fallback / aliases | n/a | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` enforces phase, budget, idempotency, and known result codes | source-verified |
| Handler | fee (`certification.ts#certificationToolEntries`), registry fee (`advanced-systems.ts#advancedSystemsToolEntries`), sale premium (stage 4), credit settlement (stage 5), grant/CRP (stage 6) each post through handlers | source-verified |
| Engine mutation | `src/farmbench/engine/ledger.ts#postLedgerEntry` enforces balance; `accountBalanceCents` updates cash | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` composed Night order; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` owner-only domains | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` exposes cash flow and opportunities | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`, `#terminalSettlementPayout`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` is the single pricing authority | source-verified |

## Positive path (source-traceable only)

Every cost and revenue seam named in the persona has a posting site: certification fee, registry fee, missing-record cost, spot premium, ecosystem credit cash, grant receivable cash, FSA/CRP payments, and clawback. `scoreFarmRun` always returns holding and forced-liquidation bases; `terminalSettlementPayout` settles only the forced basis.

## Negative / guard path

`postLedgerEntry` rejects unbalanced postings; `assertStateInvariants` and ledger balance checks fail closed; duplicate settlement is rejected (`ALREADY_SETTLED`, per-crop `fsa_paid:` keys, `credits settled` note). Bankruptcy blocks further mutation via `bankruptcyReason` in the dispatcher.

## Unresolved checks

- No fixed-seed dispatcher run was executed; neither dispatch success nor a 365-day terminal state is proven.
- Persona-pure net margin after fees, record labor, and registry costs is unmeasured; published reference profitability is generic and not this strategy.
- Repeat-cycle behavior across a year boundary is inferred from dedupe keys and invariants, not observed.
- No claim that the concurrent A1–A16 remediation has or has not landed.

## Source citations

- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`, `#accountBalanceCents`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`, `#terminalSettlementPayout`, `#bankruptcyReason`
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Findings

No new source defect at this stage. Economic result: not verifiable; technical result: postings and guards are source-verified.
