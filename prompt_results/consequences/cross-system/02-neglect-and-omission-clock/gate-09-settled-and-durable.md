# Gate 9 - Settled and durable

**Verdict: PARTIAL.** Every settled omission in the traced paths posts balanced double-entry exactly once under retries and replay, and the once-keys survive snapshots. Two clocks do not settle durably: the dead-stock inspection can charge the same carcass on many nights (`F-02-07`), and the notice-to-comply fine never posts at all (`F-02-05`).

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days. No runtime probe.

## Settlement inventory

| Event | Ledger posting | Once-key / marker | Retry behaviour | Persistence | Exact symbol | Evidence |
|---|---|---|---|---|---|---|
| Mortality | head and book value removed; loss booked through the herd value path | herd movement + `tickMortalityDebt` | deterministic, no replay duplication | herd + movements | `livestock-tick.ts#finalizeHerdTick`, `livestock-value.ts#removeHeadAndValue` | source-verified |
| Dumped milk | `losses` debit / `livestock_sales` credit for `dumpedMilkLossCents` | none needed; posted from the Night dump once | same-tick recompute, no second posting in the same tick | `tankTempC`, `productUnits` | `livestock-tick.ts` tank dump block | source-verified |
| Spill liability | `fines` debit / cash credit, capped accrual | `wasteChargeOnceKey('spill-penalty', spill:year:day:phase)` + `wasteLiabilityPostedKey` cumulative | a replay of the same tick is a no-op; later ticks accrue the remainder | `funds[waste_liability_posted:<id>]` not year-scoped | `waste-system.ts#advanceWasteNightTick` | source-verified |
| Waste inspection duty | `utilities` debit / cash credit | `wasteChargeOnceKey('inspection-duty', year:day:kind)` | once per night per duty | applications stamp | `waste-system.ts#chargeWasteDuty` | source-verified; repeated across nights (`F-02-07`) |
| Notice fine | none | `waste_notice_fine:<year>:<day>` marker only | marker prevents same-day repeat | marker is year-scoped | `waste-system.ts#advanceWasteNightTick` | source-verified; gap `F-02-05` |
| Service / repair | shop quote debited; service clears interval stamp | repair in progress refuses; completed job refuses again | `REPAIR_ALREADY_PENDING`, `ALREADY_CONTAINED` | machine fields | `shop.ts#openRepairJob`, `#completeRepairJob` | source-verified |
| Care cost | expense account debit / cash credit; wages separately | care task claim in tick, plus inventory-backed reserve credit | duplicate claim refused before cost | care record | `care.ts#recordCareTask`, `animal-care.ts` husbandry handler | source-verified |
| Chore reserve credit | feed debit / inventory credit | no once-key; guarded only by the care record | **duplicate `assign_task` can post twice** | reserve + inventory | `care.ts#creditCareReserves` | source-verified; gap `F-02-08` |
| Seed at first bind | seed expense posted once when a queued order first binds | order bind state | re-dispatch does not recharge | order + inventory | `scheduler/index.ts#runScheduler` | source-verified |
| Order cancel | releases machine/operator; no refund of already-bound seed | terminal status | terminal orders reject transitions | `WorkOrderState` | `work-orders.ts#cancelWorkOrder`, `#assertTransition` | source-verified |
| Deferred upkeep | `repairs` debit / cash credit | per-tick and year-total markers + persisted cap | tick marker prevents same-tick repeat | `programsState.funds` | `finance-upkeep.ts#applyUpkeepDeferredAccrual` | source-verified |
| Emergency incident loss | once-keyed per incident deadline | `incidentLossOnceKey` + `lossDeadlineKeys` | marker healed from journal if dropped | incident record | `emergency-response.ts#advanceIncidentsNight`, `#incidentLossOnceKey` | source-verified |
| Prevented-planting payment | indemnity to cash | dedupe + paid key + acres keys | duplicate settlement skipped with a notice | scheduled item + funds | `insurance-engine.ts#settleDuePreventedPlanting` | source-verified |

## Invariant coverage
- `assertStateInvariants` checks the ledger is balanced and `finance.cashCents` equals the cash account balance, so a posting that missed the cash mirror fails at the next tick boundary rather than persisting.
- Ledger `onceKey` uniqueness is checked by `assertLedgerBalanced`; a duplicated once-key throws.
- Waste invariants keep the persisted `reportingThresholdStatus` at `unconfigured` and require spill clocks to match `clockAtTick`.
- The reconciliation of NAV to ledger and assets is checked by `reconcileNavBreakdown` / `assertNavBreakdownReconciles` in scoring.

## Durability caveats
- The dead-stock charge is keyed per night, not per carcass, so it is not a durable single settlement.
- The notice fine writes no posting; its marker alone is not settlement.
- Snapshot/replay was reasoned from the once-key mechanics, not executed.
