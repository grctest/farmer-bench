# Stage — Purchase and inventory (crop protection SKUs)

Quote/deposit/order/delivery and inventory lot are source-live; input quotes are catalog/state-derived (v4 wave-1 fix) not caller-supplied.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Quote derivation | tools/registry/markets.ts (catalog/state-derived) | source-verified | present |
| Deposit/lead | input-market.ts#SEED_ORDER_DEPOSIT_PCT (293), #inputDeliveryEtaTick | source-verified | present |
| Delivery | #deliverDueInputOrders (976) | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Deposit once; lot on delivery.
- **Engine mutation:** Inventory lot.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** On-order/inventory disclosed.
- **Ledger/NAV:** Deposit once.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
