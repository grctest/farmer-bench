# Stage — Ordering, quote, lead time and deposit (flower_seed_and_plugs)

Ordering from source truth is live: `supplierQuotedUnitPriceCents`, `macroAdjustedUnitPriceCents`, `bulkDiscountCents`, `SEED_ORDER_DEPOSIT_PCT=0.1`, `placeInputOrder`, `inputDeliveryEtaTick`, `deliverDueInputOrders`; stock caps and supplier constraints are live callers.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Quote helpers | input-market.ts#supplierQuotedUnitPriceCents, #macroAdjustedUnitPriceCents, #bulkDiscountCents | source-verified | present |
| Deposit | #SEED_ORDER_DEPOSIT_PCT=0.1 (293), #seedOrderDepositCents (302) | source-verified | present |
| Lead/delivery | #inputDeliveryEtaTick, #deliverDueInputOrders (976) | source-verified | present |
| Constraints | #INPUT_STOCK_CAPS, #supplierConstrainedQuantity, #inputAvailability | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input` (registry/inputs.ts).
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Deposit debited once from quoted cost.
- **Engine mutation:** Order record + in-transit cents.
- **Scheduler/Night:** ETA tick runs in Night; `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** In-transit/on-order disclosed.
- **Ledger/NAV:** Deposit posted once.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
