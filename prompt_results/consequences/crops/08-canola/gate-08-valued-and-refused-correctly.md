# Gate 08 — Valued and refused correctly (canola)

Gate statement: All outlets consume the same grade, moisture, shatter, and specialty truth at 1,050¢/bu with no legume credit; no caller label, fake credit, or fake specialty-oil label upgrades a lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spot/contract/specialty-oil/donation/crush quote one truth | Market sale-path tools |
| Registration | Sale tools registered | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Successor ineligible for legume quality bonus | `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor` |
| Handler | Single settled-price function | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Engine mutation | N credit resolves to zero for canola | `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` |
| Scheduler/Night caller | Night spoilage debited before sale | `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Persisted state | Shatter/damp/off-type flags travel with lot | Inventory lot persisted state |
| Observation/alert | Refusal reason disclosed | Settlement ticket reason codes |
| Recovery action | Disposal priced, never a mint | Disposal settlement path |
| Ledger/settlement | Ticket built once from canola truth | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |

Verdict: Pass — negative legume claim holds; labels cannot upgrade.
Evidence class: source-verified.
