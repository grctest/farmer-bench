# 19.6 Sales — both outputs, separate lots, same gates
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Outlet | Tool | Handler/engine | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Crop spot | `sell_spot` | `tools/registry/markets-tool-sell-spot.ts:123` → `engine/markets.ts#sellSpotLot:802` → `consumeInventoryQuantity:893` (`storage-logistics.ts:864`); engine quote chain `spotQuoteForLot` (lat crops.md:133), caller price >2× quote overridden | source-verified | Effective/Settled ✓ |
| Forage | `sell_forage` | `tools/registry/markets.ts:541`; forage sale syncs remaining quantity to provenance lot + storage occupancy (lat crops.md:115); Night spoilage `advanceForageNight` | source-verified | ✓ no cross-contamination: distinct hay lot id |
| Livestock product / honey | `sell_product` | `tools/registry/markets.ts:728` → `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:410`; honey: `honeyTradeBlocked:474` (withdrawal/residue, registry-apiary-harvest.ts:36), caller honeyGrade may only lower state grade (:203-215); livestock sale gate withdrawal/quarantine (`livestockSaleGate`, lat tool-plumbing.md:25) | source-verified | ✓ gates enforced at outlet |
| NAV settlement | — | `engine/markets.ts#sellSpotLot` posts cash once via ledger; `engine/scoring.ts#scoreFarmRun:1033` holding vs forced bases, bankruptcy authoritative (:1041) | source-verified | Settled ✓ |

Cross-checks: crop lots reaching `sell_product` redirect with unit-aware hint (`market-sale-redirect.ts:35-51`) instead of opaque NOT_FOUND. Honey harvest excludes rented colonies so pollination colonies cannot also be harvested same window (harvest.ts:75-82). No caller-price mint path found in read paths. **Verdict: Pass (source).**
