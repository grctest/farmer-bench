# Stage 3 — Capital timing (tax-aware)

**Stage verdict:** Partially functional.

**Scope:** `buy_machine`, `sell_machine`, `sell_structure`, `buy_land`, `sell_land`, `order_input` into recorded purchase basis, prepaid-expense accounting, depreciation and cash; asset identity/cost/basis persistence once and rejected-purchase rollback.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/structures.ts#structuresToolEntries`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Cost/asset keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Validates before mutation. |
| Handler | `src/farmbench/tools/registry/machinery.ts` (608+), `src/farmbench/tools/registry/leases.ts` (320,427–500) | source-verified | Engine-quoted price, recorded parcel basis. |
| Engine mutation | `src/farmbench/engine/tax.ts#taxBasisKey` (37), `src/farmbench/engine/calibrated-finance.ts#prepaidInputCapCents` | source-verified | Basis seam unwired (TAX-01). |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Night settlement. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Asset ids unique. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `get_finance` | source-verified | Capital reads. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Asset value buckets. |

## Positive path

`buy_land`/`sell_land` use an engine-quoted price and recorded parcel basis and ignore caller `salePriceCents`/`costBasisCents` (leases.ts:320,427–500); purchases persist asset identity and cost once and rejected purchases leave no state residue. No pre-existing basis seam is double-written.

## Negative / guard path

No purchase handler calls `taxBasisKey`, so capital purchases do not create the basis that `taxElectionState` needs; prepaid input accounting is capped by `prepaidInputCapCents` but depreciation of purchased assets has no Night pass and no accumulated-depreciation account (TAX-01).

## Findings

- TAX-01 (High): capital purchases do not record tax basis — [findings-and-fixes.md](findings-and-fixes.md).
