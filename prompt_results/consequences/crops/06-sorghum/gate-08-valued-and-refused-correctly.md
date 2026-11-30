# Gate 08 — Valued and refused correctly (sorghum)

Gate statement: All outlets consume the same grade, moisture, frost, and safety truth at 450¢/bu on sorghum's own profile; no caller label or corn repricing upgrades a lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spot/contract/feed/donation quote one truth | Market sale-path tools |
| Registration | Sale tools registered | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Grade gates equal at every outlet | Sale-path grade-gate path |
| Handler | Single settled-price function | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Engine mutation | Moisture discount in cents | `src/farmbench/engine/harvest.ts#moistureDiscountCents` |
| Scheduler/Night caller | Night spoilage debited before sale | `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Persisted state | Wet/frost/sample flags travel with lot | Inventory lot persisted state |
| Observation/alert | Refusal reason disclosed | Settlement ticket reason codes |
| Recovery action | Disposal priced, never a mint | Disposal settlement path |
| Ledger/settlement | Ticket built once at 450¢/bu truth | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |

Verdict: Pass — sorghum truth held; pricing as corn impossible via caller label.
Evidence class: source-verified.
