# Gate 9 — Settled and durable

**Verdict: Fully functional (source-verified).**

Seed, fuel, drying, freight, sale, receivable, liability and NAV post through
single-writer ledger entries with once-keys. Replay and duplicate completion
cannot double-post because the once-keys are persisted on the lot/ledger and the
state invariants assert non-negative quantity and unique ids.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `harvest_field`, `sell_spot`, `settle_elevator`, `manage_storage dry_batch`, `dispose_refused_lot`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`. |
| Handler | `registry-work-order-harvest.ts`, `markets-tool-sell-spot.ts`, `logistics.ts`, `registry/storage.ts#dryBatch`. |
| Engine mutation | `crop-completion-harvest.ts` (harvest ledger), `market-system.ts#postMarketRealizedLoss`, `drying.ts#dryGrainLot`, `ledger.ts#postLedgerEntry`. |
| Scheduler / Night caller | `tick.ts#runTick`; `market-system.ts` Night pass. |
| Persisted state | `ledger[]` entries (`memo`, `amountCents`, `onceKey`), `inventory[].dryingFeePaidCents`, `dryerBatchOnceKey`, `dryerBatchFeeOnceKey`, `combineLossApplied`, `harvestReport.dryBeanShatterLb`. |
| Observation / alert | `get_ledger`, `get_storage_status` receipts. |
| Recovery action | n/a. |
| Buyer / disposal gate | `cropQualityRefusal`. |
| Ledger / NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`, `#forcedLiquidationNav`, `state/invariants.ts#assertStateInvariants`. |
| Source symbols | `drying.ts#dryerBatchOnceKey`, `#dryerBatchFeeOnceKey`; `storage-logistics.ts#clampDryBeanHeatRecovery`; `harvest.ts#harvestToInventory` (`combineLossApplied`); `ledger.ts`. |
| Evidence class | source-verified |

## Once-key / idempotency checks

| Effect | Once-key / stamp | Duplicate outcome |
|---|---|---|
| Harvest combine loss | `lot.combineLossApplied` | second harvest cannot double-apply |
| Drying fee + fuel | `dryerBatchOnceKey`, `dryerBatchFeeOnceKey` | duplicate `dry_batch` is a no-op |
| Heat damage | `lot.heatDamageApplied` (tempC, share, moisturePct) + `dryingHeatDamageApplies` | repeat batch cannot compound |
| Market realized loss | `market-system.ts#postMarketRealizedLoss` once-key | replay posts once |
| Disposal | `dispose_refused_lot` once-key | repeat disposal is a no-op |
| Final NAV | `scoring.ts#computeNav` (read-only) | deterministic |

## State invariants

- `assertStateInvariants` asserts inventory quantity ≥ 0, unique lot ids, and
  that `valueCents` is a safe integer.
- Because `dry_bean` lots are `lb`, the moisture/grade settlement math uses the
  per-pound branches (`dryBeanDockCentsPerLb`), avoiding an unintended bushel
  conversion.

## Replay / snapshot checks (source-derived)

- All dry-bean lot fields are plain JSON on `inventory[]` / `field` and are
  round-tripped by the persistence layer (`persistence-formats.md`).
- `state.dryer.airTemperatureC` and `state.ledger` keys are persisted; no
  hidden generator state is read by the sale path.
