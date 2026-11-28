# Stage — Inventory, delivery and lot creation (flower_seed_and_plugs)

`mintOrderedSeedLot` creates a uniquely identified lot with persisted quantity, crop identity and price; cancellation rolls back; `inputOrdersInTransitCents` reconciles cash.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Lot creation | input-market.ts#mintOrderedSeedLot | source-verified | present |
| Cancel | #cancelInputOrder rolls back | source-verified | present |
| Reconciliation | #inputOrdersInTransitCents | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input`, `cancel_input_order` (if exposed).
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Delivery mints lot; cancel posts nothing.
- **Engine mutation:** Inventory lot with crop identity.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Lot identity disclosed.
- **Ledger/NAV:** Deposit only once; no double-post.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
