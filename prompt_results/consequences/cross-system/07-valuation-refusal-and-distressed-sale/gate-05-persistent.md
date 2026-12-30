# Gate 5 — Persistent

**Verdict: Pass (source-verified).** Grade/hold/withdrawal stamps, blacklists, standing,
liens, receivables and settlement records are persisted in state, survive the documented
ticks/phases, and are not cleared by the crop-year rollover.

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Any sale/refusal; `end_day`/`advance_one_day`; `manage_storage`; `manage_livestock`; `pledge_collateral`/`release_lien`; `send_to_processing` |
| Registration / availability predicate | All registered with their phase predicates |
| Handler | Writes to `state.inventory`, `state.livestock`, `state.extendedSystems`, `state.programsState`, `state.reputation`, `state.scheduled`, `state.ledger` |
| Engine mutation | `withPersistedRefusalReason` (dormant, F3), `binGradeAfterMixing` derived, `lotHoldUntilTick`, `herd.treatments`, `applyDeliveryWindowMisses`, `recordBuyerSale`, `postEvasionFine`, `persistElevatorSettlement`, `recordLienRelease`, `withProcessorSlotBooking` |
| Scheduler / Night caller | `advancePhase` (`clock.ts`) only advances counters; Night effects persist in same structures; no year-boundary clear is wired |
| Persisted state | `grade`, `moisturePct`, `quarantined`, `lotHoldUntilTick`, `refusalReason`; `herd.treatments`, `quarantineUntilDay`, `clinicalSick`; `marketSalePaths.blacklistedBuyers`, `counterpartyStanding`; `programsState.applications`; `reputation.counterparties`; `elevator.settlements`; `scheduled[]` receivables |
| Observation / alert | `get_food_safety_status`; `sales.saleableLots`; `buyerStanding`; `contracts.defaultMarkers`; `namedDeadlines`; `forcedWindowDeadline` |
| Recovery action | Paid actions that clear/convert only the real field (`dry_batch`, `sample_lot`, `release_lien`, `appeal_contract_default`, wait-out) |
| Buyer / disposal gate | Gate reads after rollover are the same pure functions on the same state |
| Ledger / NAV settlement | Ledger is double-entry; `writeSnapshotImpl` persists canonical JSON + hash, `readLedgerRows` verifies each row; `assertStateInvariants` re-checks reconciled cash/ledger |
| Exact source symbol(s) | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#readLedgerRows`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertElevatorSettlements`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (state-only) |
| Evidence class | `source-verified` |

## Year-boundary findings

- `advancePhase` computes the new `yearIndex` and `day = 1`; it has no reset of inventory
  grades, hold ticks, quarantine, buyer blacklist/standing or program applications.
- `assertMarket`/`assertReputation`/`assertProgramsState` invariants validate those fields
  but do not clear them.
- `settledLotPriceCents`, `buyerStandingBlock`, `livestockSaleGate` and
  `forcedLiquidationNav` all read the same persisted state after day 365; there is no
  year-scoped regrade, hold clear or standing reset in the source.
- One already-bounded housekeeping exception: direct-sales counters and delivery-window
  booking keys are day/year-scoped (`directSales`), but standing and prices read the
  persisted counterparty standing, not the daily counter.

Outcome: **Pass** for persistence and year-boundary carryover; the defect is that one
value (`refusalReason`) is never persisted in the first place (F3).
