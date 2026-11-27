# Stage 7 — Profit

Stage verdict: Not verifiable from source — cost and revenue postings and NAV buckets are traceable, but no fixed-seed 365-day run was executed and payback cannot be asserted.

## Scope

Identify every public finished-good outlet, reconcile raw cost, capital, labour/energy, spoilage, channel friction, receivables, inventory, and NAV over 365 days, and repeat a batch/sale cycle with traceability/withdrawal invariants.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | stage 1–6 entries; no profit-only tool | source-verified |
| Provider schema / fallback / aliases | n/a | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (budget, idempotency, known codes) | source-verified |
| Handler | capital, batch, shelf-life, and sale handlers post through `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine`, `#processValueAddedBatch`, `#advanceProcessingNight`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`; `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState`; `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | source-verified |
| Observation | `get_value_added_status`, `get_postharvest_status`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` include structures, inventory, receivables, debt | source-verified |

## Positive path (source-traceable only)

All named cost seams have posting sites: line capital, batch labour/energy, one-time spoilage haircut, direct labour, contract/collections friction, and sale cash/receivables. `scoreFarmRun` returns both NAV bases.

## Negative / guard path

`postLedgerEntry` rejects unbalanced postings; built-in dedupe (`credits settled`-style notes, direct per-day counters, work-order ids) prevents double settlement; bankruptcy blocks mutation.

## Unresolved checks

- No fixed-seed dispatch run, no terminal-state or harness-fault check, and no persona-pure payback measurement.
- Unit conversion of postharvest lots (F10-02) changes capacity/cost math; effect on margin unmeasured.
- Specialty/IP and forward-collection timing for finished goods were not exercised.

## Source citations

- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`

## Findings

No new source defect at this stage. Economic result: not verifiable; technical result: partial.
