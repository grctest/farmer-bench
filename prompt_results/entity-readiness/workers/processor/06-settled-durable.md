# Settled and durable — accounting, invariants, persistence

Covers the **Settled and durable** gate and the invariants/accounting half of section-3 **stage 8**.
Evidence class: `source-verified`; no runtime probe was performed.

## Settlement trace

1. At `send_to_processing`, `removeHeadAndValue` removes live head and book value; the handler
   builds entries with `livestockSaleBookValueEntries(valueRemovedCents, { proceedsCents:
   fullCertifiedPayoutCents, proceedsAccountId: 'receivables' })` and posts one balanced ledger
   entry. The receivable is the full claim; the delivered amount may be lower when transport
   mortality or late-sale discount applies.
2. The scheduled row is a `kind:'processing'` item with `dueDay`/`dueYearIndex` from the accepted
   slot, `amountCents` (net collectible), optional `missedPickupCents` (write-off shortfall), and
   `pickupMissCount`.
3. Night market pass (`clock.phase === 'night'`) executes `settleDueProcessing`. Once due:
   - `PROCESSING-MISSED-PICKUP:<itemId>:<missCount>` debits `losses` and credits `receivables`;
   - `PROCESSING-PAYMENT:<itemId>` debits `cash` and credits `receivables`;
   - the scheduled row is removed and the source herd's `lastPickup*` fields are written.
4. A pickup miss before settlement reschedules the row +3 days and adjusts `amountCents` and
   `missedPickupCents`; the write-off key includes the miss count, so a second miss does not collide
   with the first key.
5. `processorDeliveryUsage`/`processorSlotLedger` are persisted on `extendedSystems`; the
   invariant hub validates keys/dates/counts.

## Evidence matrix

| Check | Result | Anchor | Evidence class |
|---|---|---|---|
| Receivable booked at send | `receivables` debit; balanced against `livestock`/`livestock_sales`/`losses` | `engine/livestock-value.ts#livestockSaleBookValueEntries`; `tools/registry/markets.ts` (`send_to_processing`) | source-verified |
| Dated collection | Scheduled day from accepted `slot.slotDay`; `settleDueProcessing` uses `dueYearIndex*365+dueDay <= now` | `engine/market-system.ts#settleDueProcessing` | source-verified |
| Once-only posting | `postLedgerEntry` memo keys `PROCESSING-PAYMENT:<id>` and `PROCESSING-MISSED-PICKUP:<id>:<count>`; row removed on settle | `engine/market-system.ts#settleProcessingItems`; `engine/ledger.ts#postLedgerEntry` | source-verified |
| Missed-pickup write-off | Phantom receivable written off to `losses` once per miss; notice `PROCESSOR_PICKUP_MISSED` | `engine/livestock.ts`; `engine/market-system.ts#settleProcessingItems` | source-verified |
| Slot ledger durability | Keyed `<processorId>:<year>-<day>`; validated by `assertNutrientAndProcessorSeams` | `engine/livestock-processing.ts#processorSlotLedgerKey`; `engine/state/invariants-extra.ts#assertNutrientAndProcessorSeams` | source-verified |
| Reputation bounds | Persisted 0..100 integer score; invariant runs on the full hub | `engine/state/invariants-community.ts#assertReputation` | source-verified |
| Reputation round-trip | Snapshot serialize/parse round-trip keeps every standing key and score; reload invariant | `engine/state/invariants-standing-reload.ts#assertStandingReloadRoundTrip` | source-verified |
| Invariant hub wiring | `assertStateInvariants` includes reputation, standing reload, scheduled items, ledger and extended sub-seams; called by `runTick` (night cadence / validate flag) and snapshot reads | `engine/state/invariants.ts#assertStateInvariants`; `engine/tick.ts#runTick` | source-verified |
| Year-boundary persistence | `reputation` is part of the `FarmState` aggregate and is not reset by the clock rollover; the base key survives into the next crop year | `engine/clock.ts#advancePhase`; `engine/scenario.ts` (pre-seed); no reset seam in `engine/tick.ts` | source-verified |
| NAV treatment | Processor standing is not valued into NAV by design; only neighbour and landlord standing feed `environmentalQualityBreakdown`; the receivable sits on the balance sheet and is settled to cash | `engine/scoring.ts#environmentalQualityBreakdown`; `engine/scoring.ts#computeNav` | source-verified |
| Ledger balanced | `assertLedgerBalanced` inside the invariant hub; delivery posting test (`enh-slice-07b`) asserts one balanced entry per account | `engine/ledger.ts#assertLedgerBalanced`; `tests/unit/engine/enh-slice-07b.test.ts` (committed-artifact) | source-verified / committed-artifact |

## Durability assessment

- **No duplicate or missing leg** found in the source path: one receivable at send, one cash leg (or
  one write-off) at settlement, one row removal. The memo keys make a repeated settlement call
  idempotent; the scheduled row is removed after settlement.
- The `processor` standing state is in the canonical state, has explicit bounds and a reload
  round-trip invariant, and is not reset across tick or year boundaries.
- **Not executed**: no fixed-seed 365-day run or snapshot round-trip was run in this audit.
  Source-derived evidence cannot prove that no runtime/hash path fails.

## Status

- **Settled and durable: pass by source trace**, with no Critical/High accounting defect found.
  The only standing periodicity caveat is PR-M1 (per-id key never exists, so there is nothing
  per-processor to persist).

