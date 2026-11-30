# Gate 08 — Valued and refused correctly (sunflower)

Gate statement: All outlets consume the same grade, moisture, damage, and specialty truth in pounds at 25¢/lb; no caller label or bushel conversion upgrades a lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spot/contract/specialty-oil/donation/crush quote one truth | Market sale-path tools |
| Registration | Sale tools registered | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Specialty identity gates equal everywhere | `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` |
| Handler | Single settled-price function in pounds | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Engine mutation | Bird/disease grade caps applied before pricing | Harvest-report grade caps |
| Scheduler/Night caller | Night spoilage debited before sale | `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Persisted state | Damaged/damp/off-type flags travel with lot | Inventory lot persisted state |
| Observation/alert | Refusal reason disclosed | Settlement ticket reason codes |
| Recovery action | Crush/disposal priced, never a mint | Disposal settlement path |
| Ledger/settlement | Ticket built once from pound truth | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |

Verdict: Pass — pound truth held; bushel relabel cannot upgrade.
Evidence class: source-verified.
