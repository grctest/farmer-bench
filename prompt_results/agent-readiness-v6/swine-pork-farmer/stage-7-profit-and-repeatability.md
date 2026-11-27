# Stage 7 — Profit and repeatability

Stage verdict: Not verifiable from source — postings, NAV buckets, and rejection guards are traceable, but no fixed-seed grow-out, payback, or second-cycle probe was run.

## Scope

Settle feed, housing, health, processing, and sale costs once; include herd, inventory, structures, receivables, and liabilities in NAV; repeat a grow-out cycle and test rejection/rollback through day 365.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | stage 1–6 entries; no profit-only tool | source-verified |
| Provider schema / fallback / aliases | n/a | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (idempotency, budget, bankruptcy) | source-verified |
| Handler | all mutation handlers post through `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Engine mutation | feed/health/processing/sale engines named in stages 3–6 | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`; `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | source-verified |

## Positive path (source-traceable only)

Every named cost seam has a posting site and each asset/liability has a NAV bucket; `scoreFarmRun` returns both bases.

## Negative / guard path

`postLedgerEntry` rejects unbalanced postings; sale/gate rejections return before mutation; bankruptcy blocks further mutation; duplicate settlement keys prevent double posting.

## Unresolved checks

- No fixed-seed 365-day grow-out, no second-cycle test, and no terminal-state/harness-fault probe.
- Feed-conversion economics unmeasured; F13-01 means the published FCR helper does not drive live feed draw.

## Source citations

- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`
- `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`

## Findings

No new source defect. Economic result: not verifiable; technical result: broad source support with one low-severity published-only helper.
