# Stage 7 — Harvest and sale

## Intent

`lat.md/events-markets.md#Markets-and-prices`, `lat.md/marketing-channels.md#Elevator-and-freight`, `lat.md/livestock-systems.md#Movement-processing-and-reportables`, and `lat.md/compliance-trade.md#Food-safety` require real egg, spent-hen, and meat-chicken settlement, processor slots, withdrawal gates, and traceable lots.

## Surface trace

- `sell_product` is registered at `src/farmbench/tools/registry/markets.ts:529-669` and delegates to `sellLivestockProduct` in `src/farmbench/tools/livestock/registry-livestock-sales.ts:190-961`.
- `process_livestock` is registered at `src/farmbench/tools/registry/animal-care.ts:818-992`.
- `send_to_processing` is registered at `src/farmbench/tools/registry/markets.ts:891-1207`.
- Receivable collection is in `src/farmbench/engine/market-system.ts#settleDueProcessing` (`:708-773`).

## What works — runtime-probed

- Normal egg collection created inventory lots; `sell_product eggs` posted cash and applied shell-quality/welfare pricing.
- `send_to_processing` calculated per-head broiler value, booked a receivable, and collected it on the due Night.
- Withdrawal blocked product sale, processing, and live processing dispatch with the correct remaining ticks.
- Spent-hen spot sale worked when a live herd remained.

## Broken or misleading

### CF-24 — scheduled sale double-removes processed birds

For head-denominated products, `sellLivestockProduct` assumes the sold inventory still corresponds to live head and removes that many animals when `schedulePickup` is true (`registry-livestock-sales.ts:794-840`). `process_livestock` has already removed those birds.

**Runtime-probed.** Processing 10 of 60 layers left 50 head. Spot-selling the 10 spent hens left 50 head, but selling the same lot with `schedulePickup:true` left 40 head and retained 40,000¢ of herd value. This is double disposal and NAV corruption.

### CF-25 — partial processor delivery does not reduce herd value

`send_to_processing` reduces `head` but leaves `valueCents` unchanged (`tools/registry/markets.ts:1127-1133`).

**Runtime-probed.** Ten broilers worth 4,000¢; sending five left five head still worth 4,000¢ while creating an 890¢ receivable. The remaining herd's value should be reduced proportionally.

### CF-26 — processed lots are untraceable and can be permanently rejected

`process_livestock` mints a bare lot with no origin or source reference (`animal-care.ts:943-975`). `traceabilityComplete` requires an origin chain (`src/farmbench/engine/food-safety.ts:182-203`), and untraceable lots face a 20% foreign-matter rejection (`:91-174`).

**Runtime-probed.** The first seed-1 `meat-chicken` lot was rejected with `RESIDUE_REJECTED`, reason `FOREIGN_MATTER`, a 30,000¢ fine, and `lotId:'UNTRACEABLE'`. The draw is stable by lot id, so retrying the same lot cannot repair it.

### CF-27 — on-farm processing bypasses dressing yield and processor cost

`livestockProductLotAmounts` converts the full live weight to pounds at the full meat price (`src/farmbench/engine/animal-enterprises.ts:85-99`). `send_to_processing` applies a 72% dressing factor (`tools/registry/markets.ts:1037-1041`). No labor, capacity, or processing fee is charged by `process_livestock`.

At 3.5 kg, the two paths value one broiler at about 1,003¢ versus 719¢ before welfare/friction. Fixing traceability without fixing this arbitrage would make the bypass more attractive.

### CF-33 — selling the final processed lot can become unavailable

`sell_product` is in `LIVESTOCK_ONLY_TOOLS` and is filtered out when no livestock domain remains (`src/farmbench/tools/registry.ts:467-477,495-497`). Processing the whole herd removes that domain.

**Runtime-probed.** Processing all 60 layers, then selling the 60 spent hens, returned `PHASE_NOT_ALLOWED` with zero active herds. The agent must retain a sacrificial live bird or use processor receivables instead.

### CF-41 — raw-meat collection is a dead branch

`RAW_MEAT_COLLECT_PRODUCTS` maps broilers to `meat-chicken` (`registry-livestock.ts:214-223`), but no code writes `productUnitsByProductId['meat-chicken']`.

**Runtime-probed.** `manage_livestock collect product:'meat-chicken', unit:'kg'` returned `INSUFFICIENT_INVENTORY`. `process_livestock` is the only working meat-lot source.

## Exact fixes

1. Add processed-lot provenance (`headAlreadyRemoved`, `sourceHerdId`) and never remove live head when selling such a lot; reduce value if a true live-head sale remains supported.
2. Use a shared head/value removal helper in `send_to_processing`.
3. Stamp processed lots with origin/traceability data and test seed-1 meat sale deterministically.
4. Apply dressing yield, labor, capacity, and fees to on-farm meat processing, or route broilers exclusively through the processor.
5. Gate `sell_product` on matching inventory/provenance, not on a currently live herd.
6. Remove or wire the raw-meat collection branch.

## Verdict

**Exposed: yes. Reachable: yes. Functional: partial.** Eggs and processor receivables settle, but processed poultry has double-removal, NAV, traceability, yield, and terminal-sale defects.
