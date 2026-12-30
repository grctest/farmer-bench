# Gate 9 — Settled and durable

Re-verified against the current checkout on the audit date. **Verdict: Fully functional (source-verified).**

Seed, N, hive, fuel, drying, inventory, receivables, liabilities and NAV post
once; duplicate completion cannot re-mint because the harvest clears the stand
and a second apply sees no stand.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `field_work` (planting/harvest/spray), `manage_storage`, `sell_spot`/`sell_direct`/`settle_elevator`, `manage_bees`. |
| Registration & availability predicate | `registry.ts`. |
| Handler | `registry-work-order-*`, `storage.ts`, markets tools. |
| Engine mutation | `crop-completion.ts` (seed cost, stand), `crop-completion-harvest.ts` (lot, repairs, residue, harvest summary), `market-system.ts` (storage loss), `ledger.ts#postLedgerEntry`. |
| Scheduler / Night caller | `tick.ts#runTick`; `crop-completion` runs when a work order completes. |
| Persisted state | `state.ledger.postings`, `finance.cashCents`, `inventory[]`, `harvestSummaries[]`, `field.fieldHistory[]`, `state.notices`. |
| Observation / alert | `manage_harvest status` returns `harvestSummaries`; `get_nav_breakdown`. |
| Recovery action | n/a |
| Buyer / disposal gate | `settledLotPriceCents` → `sellSpotLot` / `buildSettlementTicket`. |
| Ledger / NAV | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`; `state/invariants.ts#assertStateInvariants`; `harvest-summary.ts#assertHarvestSummaryState`. |
| Source symbols | `harvest.ts#hasCombineLossApplied`; `harvest-summary.ts#upsertHarvestSummary`; `crop-completion-harvest.ts#applyHarvestCompletion` (clears stand); `crop-completion.ts:1789` (terminate); `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#buildSettlementTicket`; `drying.ts#dryerBatchOnceKey`. |
| Evidence class | source-verified |

## Durability evidence

- **Replay.** `applyHarvestCompletion` requires `field.cropStand?.cropId ===
  crop.id`; it clears the stand in `applyHarvestFieldChanges`. A replayed
  completion on the same order finds `cropStand === undefined` and throws
  `TypeError` before any second lot or ledger entry. (Source-derived; not
  re-probed.)
- **Combine loss once.** `hasCombineLossApplied` stops the Night pass charging
  the same lot twice.
- **Harvest summary.** `upsertHarvestSummary` keys `fieldId:cropId:yearIndex`,
  so a different completion for the same crop-year aggregates rather than
  duplicating; `assertHarvestSummaryState` rejects duplicates/negative values.
- **Drying batches.** `dryerBatchOnceKey`/`dryerBatchFeeOnceKey` bind batch
  fuel/fee ledger entries; `AERATION_MAX_FAN_HOURS_PER_DAY` caps fan usage.
- **Seed/N/hive.** Seed cost is posted at planting (`seedExpenseCents`),
  nutrient uptake mutates the soil pool once per tick, hive costs post through
  the apiary/ledger; none are re-applied by the storage or sale paths.
- **NAV.** `computeNav` values inventory at lot `valueCents` with the
  forced-liquidation haircut (`inventory: 0.85`), so realised sale cash and
  inventory value reconcile exactly once.
- **Year rollover.** Ledger, receivables, debts, field history, crop stand and
  lot condition survive via state (`crop-completion.ts:1789`);
  `assertStateInvariants` runs on load/replay.

## Residual risk (not probed)

The duplicate-completion guarantee was derived from the stand-cleared guard,
not from a run. The invariant `assertHarvestSummaryState` is only exercised if
the harness calls it; this audit did not execute `assertStateInvariants`.
