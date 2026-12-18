# Gate 9 — Settled and durable

> Required proof: seed, N, fuel, drying, inventory, receivables, liabilities and NAV post once and
> survive replay/year rollover.

**Verdict: Pass (source-level; runtime replay not re-probed).**
Run identity: seed 1 (repeat 2/3 for replay claims), 730 days for year-boundary, `realism_v1`, `full`/`individual` resolved, `baseline`/`standard`/`pragmatist`.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage` `dry_batch`, `sell_spot`, `settle_elevator`, `activate_work_order`. |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`. |
| Handler | Field-work, storage, markets and logistics handlers. |
| Engine mutation | Ledger + inventory + finance.cashCents writes; work-order terminal status. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts`; `src/farmbench/engine/market-system.ts`; `src/farmbench/engine/finance-system.ts`. |
| Persisted state | `ledger.postings` (monotonic `POST-` ids), `finance.cashCents`, `inventory`, `workOrders`, `programsState.applications` markers, `dryingBatches`, notices. |
| Observation/alert | Tool envelopes carry `stateHash`, `navCents`; `get_nav_breakdown`; notices. |
| Recovery action | Retry is idempotent by order id / once key. |
| Buyer/disposal gate | Settlement ticket persisted by `#persistElevatorSettlement` / `#elevatorSettlementTicketId`. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`, `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `#reconcileNavBreakdown`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. |
| Exact source symbols | Harvest lot id `L-<order.id>` (`src/farmbench/engine/crop-completion-harvest.ts`); `src/farmbench/engine/drying.ts#dryerBatchOnceKey`; `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`; `src/farmbench/engine/scheduler/work-orders.ts` terminal status transitions; `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` (idempotent zone commit). |
| Evidence class | source-verified. |

## Once-only and replay reasoning

1. **One completion per work order.** `applyCropWorkOrderCompletion` runs only in the pass where the
   scheduler reports `progressed.order.status === 'complete'` (`scheduler/index.ts`); a terminal order
   is not selected again. Zoned commits are additionally guarded by an idempotent commit bit
   (`applyZoneCompletion` returns the identical state on re-commit).
2. **One lot per harvest order.** The lot id is `L-<order.id>`; a replayed completion cannot append a
   second lot with the same id without failing the unique-id invariant.
3. **One drying charge per batch.** `#dryerBatchOnceKey` guards fuel and commercial fee postings;
   `#recordFinishedDryingBatch` stamps the batch record.
4. **One elevator payment per ticket.** `#elevatorSettlementTicketId` is persisted per payment and a
   retry naming the same lot or ticket is refused before any ledger write.
5. **One Night shrink posting per day.** `postMarketRealizedLoss` writes the storage/heating loss with
    a balancing inventory credit in the same pass; the lot quantity is the persisted debit side.
6. **Invariants close the loop.** `assertStateInvariants` checks ledger cash equals
   `finance.cashCents` and term loans equal `termLoans`, runs `assertLedgerBalanced`, validates each
   crop stand, and `#scoreFarmRun` reconciles the NAV breakdown to the total. A duplicated posting or
   a lost lot would fail at the phase boundary.

Year rollover does not reset any of these: ledger postings, once-key markers, batch records, work
orders and lot state are ordinary persisted collections; the clock change only changes `yearIndex`.

Residual risk: this is a code trace, not an executed replay. The golden/no-op canary and the
reference-year artifact are the runtime proof, and they were **not** run here.
