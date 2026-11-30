# Gate 08 — Valued and refused correctly (oats)

Gate statement: All outlets consume the same grade, moisture, mould, and safety truth on the 32 lb/bu basis at 400¢/bu, and no caller label upgrades a lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spot/contract/feed/donation outlets quote from one truth | Market sale-path tools |
| Registration | Sale tools registered with schemas | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Grade gates apply equally at every outlet | Sale-path grade-gate path |
| Handler | Single settled-price function for all outlets | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Engine mutation | Moisture discount applied in cents | `src/farmbench/engine/harvest.ts#moistureDiscountCents` |
| Scheduler/Night caller | Night spoilage already debited before sale | `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Persisted state | Low-test-weight, wet, mouldy flags travel with lot | Inventory lot persisted state |
| Observation/alert | Refusal/downgrade reason disclosed | Settlement ticket reason codes |
| Recovery action | Disposal path priced, never a value mint | Disposal/donation settlement path |
| Ledger/settlement | Ticket built once from settled cents | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |

Verdict: Pass — one truth at every outlet; relabel cannot upgrade.
Evidence class: source-verified.
