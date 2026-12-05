# 6 Marketing — Partially functional (source-verified); F10-01 fixed, neighbour bypass open

| Outlet | Tool / handler | Engine price (caller ignored) | Gates |
|---|---|---|---|
| `sell_product` order 52 M/A/E (`tools/registry/markets.ts:728`) | `sellFinishedGoodLot` (`:138`) for `processed_*` when `finishedGoodPriceCentsPerKg` defined | `PROCESSING_LINES[kind].salePriceCentsPerKg` (`value-added-processing.ts:205`); caller price keys filtered to `ignoredArgs` | `finishedGoodSaleGate` (`:196`) incl. EXPIRED/WITHDRAWAL/TRACEABILITY; batch+processedFromLotId consistency (`:176`); lien. **Hidden without livestock domain** (`registry.ts:732 LIVESTOCK_ONLY_TOOLS`) — produce-only farms cannot see it (handler redirects canning/freezing to sell_direct) |
| `sell_direct` order 78 (`market-channels.ts:403`) | direct channel handler `:787` | finishedPrice from register; `directSalePriceCents`/`directPremiumPct` for non-finished; caller price/grade → ignoredArgs (`:835`) | channel type/crop/certification/capacity (`directCapacityRemaining`)/standing/lien by lot id (`:720`)/`gradedLotSaleGate` (`:765`)/`finishedGoodSaleGate` (`:788`) |
| `settle_specialty_contract` (`markets-specialty.ts:840`) | handler `:995` | specialty settlement (`identityPreservedSettlementCents` family) | **`finishedGoodSaleGate` block ⇒ return code=block** (`:997-1012`) — includes EXPIRED_PRODUCT now. **F10-01 verified FIXED at source** for this outlet |
| `place_limit_order` Night fill | `engine/market-system.ts:settleLimitOrdersNight` | engine quote at close | `finishedGoodSaleGate` (`:1451`) before `sellSpotLot` |
| Neighbour trade / donation | `engine/community.ts:neighbourSaleBlock:388` | standing-priced | uses `finishedGoodSaleBlock` (food-safety: withdrawal+traceability only, **no spoilage**) + `sharedOutletLotBlock` (lot-level, no batch knowledge) ⇒ **spoiled processed_* can pass this outlet** — F10-02 High |
| Forward/sign | `sign_marketing_contract`/`sign_specialty_contract` (`markets-specialty.ts:401`) | `FORWARD_PREMIUM_BPS=450`, clamped floors (`marketing-contracts.ts:134,403`); specialty premium capped | documents via `file_specialty_document:589`; `sample_lot:654` state-derived identity; `record_isolation:727` live writer (prompt-note verified); cleanout/refuge gates in `specialty-contracts.ts` |
| Collections | `settleDueCollections` (`marketing-contracts.ts:315`, caller `:970`) | buyer-default haircut/recovery pct | Night-scheduled |

Do not confuse `send_to_processing` (livestock-carcass receivable,
`LIVESTOCK_ONLY_TOOLS`) with finished-good sales — correctly separate.

Verdict: main three outlets enforce lineage/withdrawal/spoilage + engine
price; neighbour outlet does not enforce spoilage. Partially functional.
