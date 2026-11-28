# Stage — Purchase and inventory (seed-* / variety ids)

Ordering, quote, deposit, integer quantity, lead, delivery and lot creation are source-live and at-most-once; no defect found in this stage.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Quote/deposit | input-market.ts#supplierQuotedUnitPriceCents, #SEED_ORDER_DEPOSIT_PCT=0.1 (293) | source-verified | present |
| Order/delivery | #placeInputOrder (532), #inputDeliveryEtaTick, #deliverDueInputOrders (976) | source-verified | present |
| Integer quantity | requireSeedInventoryForPlantOrder (1297) checks Number.isSafeInteger | source-verified | present |
| Lot identity | #mintOrderedSeedLot carries crop id and price | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input` (registry/inputs.ts).
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Deposit debited once; delivery mints lot.
- **Engine mutation:** Inventory lot with persisted crop identity/price.
- **Scheduler/Night:** Delivery ETA Night tick; `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** On-order/inventory disclosed by `buildObservation`.
- **Ledger/NAV:** Deposit and seed expense posted once.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
