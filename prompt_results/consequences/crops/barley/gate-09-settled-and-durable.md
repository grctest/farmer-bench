# Gate 9 — Settled and durable

**Verdict: Pass** (source-verified)

- **Ticket authority** — `buildSettlementTicket` builds the graded ticket; `gradeDiscountFromPriceCents` is the rate-based haircut (not a residual guess); `wetLotSettlementAdjustment` applies catalog drying/shrink with the paid-drying credit capped once.
- **Once-only settlement** — `elevatorSettlementTicketId` is a deterministic replay key; a retry that echoes the lot or the issued ticket id hits `ALREADY_SETTLED` before any ledger write. Partial lots carry the settled bushels and a per-lot/day index in the ticket key.
- **Ledger** — `postLedgerEntry` posts the ticket to cash/receivables and inventory; harvest posts seed/N/fuel/drying/freight as they occur; `computeNav` values lots, structures, receivables and cash from state.
- **Snapshot / replay** — settlement idempotency keys are persisted in `elevator.settlements`, not in memory; the dispatcher commits a replacement `FarmState` only after validation.
- **Year rollover** — `elevator.settlements`, ledger, inventory lots and receivables persist across the year boundary; retained `harvestSummaries` keep `fieldId:cropId:yearIndex` rows.
- **Durable invariants** — `assertStateInvariants` validates the settlement, harvest-summary and inventory state (no duplicate keys, reconciling net, bounded moisture).

**Caveat (from Gate 8, not a double-post):** the `settle_elevator` malting block can post an inflated price for a storage-downgraded feed lot exactly once — a valuation error, not duplicate posting. Settled-and-durable still passes because cash/ledger/NAV post once and survive replay; the price basis defect is tracked in F1.
