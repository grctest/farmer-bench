# Gate 9 — Settled and durable

**Verdict: Functional (source-verified).** Postings are balanced, once-keyed or
idempotency-stamped, and NAV reconciles to the same persisted state.

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | Harvest/repair/sale/storage tools plus `get_balance_sheet`, `get_nav_breakdown`, `get_insolvency_status`, `close_period`. |
| Handler | `postHarvestLedger` (rock/stone repairs), `settleMachineFireLoss`, `settleMachineFireCleanup`, `settleMachineSpills`, `sell_machine`, `repairToolEntries`, `manage_shop`, `logistics` settlement. |
| Engine mutation | `postLedgerEntry` refuses unbalanced postings and closed ledgers, assigns monotonic `POST-` ids; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` gate fire, spill and leak postings; `hasCombineLossApplied` + `combineLossApplied` gate duplicate combine loss. |
| Scheduler / Night caller | `createSchedulerSystem` and `createMachinerySystem` call the settlement paths once per completed order/tick; `advanceIncidentsNight` settles cleanup; `createFinanceSystem` posts routine service and accruals. |
| Persisted state | `ledger.postings[]`, `finance.cashCents`, `machinery.machines[].condition/resaleValueCents`, `inventory[]` lot quantities/values, `harvestSummaries`, `harvestLog`. |
| Observation / alert | `get_nav_breakdown` reconciles `machinery` bucket to `computeNav`; `runReconciler`-style assertion `assertNavBreakdownReconciles`; `notice` ids are stable per order/machine/day. |
| Recovery action | All paid recovery postings reconcile the same ledger; `repair_completion_key`/`pausedWorkOrderIdsForMachine` prevent duplicate repair effects. |
| Buyer / disposal gate | Sale/auction ticketing is once-keyed (e.g. `elevatorSettlementTicketId`); `auctionRealisedGrossCents`/`auctionSettlement` used consistently. |
| Ledger / NAV settlement | `computeNav` sums `lot.valueCents` + `machine.resaleValueCents` (holding); `forcedLiquidationNav` applies 0.75 to machinery; `scoreFarmRun` returns both bases; `terminalSettlementPayout` only on forced basis. |
| Exact source symbol(s) | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `#assertNavBreakdownReconciles`; `src/farmbench/engine/harvest.ts#hasCombineLossApplied`; `src/farmbench/engine/machinery.ts#repairCompletionKey`, `#pausedWorkOrderIdsForMachine`; `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#cleanMachineSpill`. |
| Evidence class | `source-verified`. |

## Durability notes

- Deterministic lot ids `L-<orderId>`, `L-<orderId>-STRAW`, `L-<orderId>-REMAINDER`
  and the `combineLossApplied` marker prevent duplicate loss/dockage across completion,
  Night and replay paths.
- Fire loss is `max(1, before.resale − after.resale)` and posts only if the
  `machine-fire-loss:<fireEventId>` once-key is absent; cleanup reuses a per-fire
  once-key.
- Spill containment/cleanup post `losses`/`cash` once per release
  (`spill-contain:<machineId>:<onsetTick>`, `spill-cleanup:<machineId>:<onsetTick>`);
  deferred postings emit an explicit deferral notice when cash is insufficient.
- `applyCombineLoss` guard `if (lot === undefined || hasCombineLossApplied(lot)) continue`
  closes the duplicate-loss path; lots produced at completion already carry
  `combineLossApplied: true`.
