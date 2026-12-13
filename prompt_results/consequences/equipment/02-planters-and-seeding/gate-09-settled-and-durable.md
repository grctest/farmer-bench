# Gate 9 — Settled and durable

**Gate verdict: PASS for the seed and repair postings that exist; PARTIAL for
cancellation reversal.**

## Posting inventory (source-verified)

| Leg | Posting | Once guard | Durability |
|---|---|---|---|
| Seed at dispatch | `seed` debit / `inventory` credit when real seed, else cash | `inputMarketSeedConsumption.workOrderIds` + `effectData.seedSettled` | journal + persisted order flag |
| Work-order fuel/wear | `fuel`/`inventory` or cash; `repairs`/cash | per progressed pass from `result.progressed` | journal |
| Repair | `repairs` = parts + labour; cash labour; inventory parts | `repairLedgerOnceKey` | journal |
| Fire loss / cleanup | `losses`/cash | per-fire event key | journal |
| Crop stand | growing NAV via stand value | completion applied once per order/zone commit | state snapshot |
| Cancellation | **no reversal** of the seed posting or inventory | **none** | seed remains gone (P2-03) |

## Duplicate-hook checks

- A queued order consumes no seed; dispatch flags `seedSettled` in the same
  write ([[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]]).
- `consumeSeedInventoryForPlantOrder` returns `ALREADY_CONSUMED` for a repeated
  work-order id ([[src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder]]).
- Zoned planting commits once per zone via commit bits.
- Replayed repair returns `ALREADY_SETTLED` before any cash or condition write.

## NAV reconciliation

The stand enters growing-crop NAV and is removed at harvest; the seed expense
reduces cash/inventory once. On cancellation the expense stands but the stand
never enters NAV, so NAV falls by the seed value with no offsetting asset.

## Evidence

Source-verified. Replay execution: **not re-probed**.
