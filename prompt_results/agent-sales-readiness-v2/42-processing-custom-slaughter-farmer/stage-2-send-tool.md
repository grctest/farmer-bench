# Stage 2 — Send tool

**Works (source-verified).** `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1057`) is registered and in the seed-1 dispatcher tool list. Its handler:

- resolves slot capacity via `processorDeliverySlots` (`:1172`) and rejects out-of-slot deliveries with a code citing the enabling tool;
- computes weight bounds (`processorWeightBounds`, `:1289-1293`) and welfare (`herdWelfare`, `:1288`), then calls `processorDeliveryAcceptance` (`:1294-1303`), rejecting with `DELIVERY_REJECTED` and the reasons (`:1304-1318`);
- derives payout from live weight × dressing share × catalog price × welfare/grade multiplier (`:1235-1272`);
- books a scheduled `kind:'processing'` item with the payout as an amount so the Night sweep can collect it (`engine/market-system.ts:864-868`), and adjusts herd/movement state.

So `send_to_processing` mutates real state and creates a receivable rather than emitting a notice.

**Broken / missing.** No send-tool defect. The "used to remove head and leave a dead-letter schedule entry" defect documented at `market-system.ts:858-860` is **resolved**: the payout is recognized at send and swept at Night.

**Fix.** None in the send path.

Grounding: `lat.md/marketing-channels.md`, `lat.md/livestock.md`, `lat.md/finance.md`.
