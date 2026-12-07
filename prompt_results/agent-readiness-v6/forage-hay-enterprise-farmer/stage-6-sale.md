# Stage 6: Sale

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: `sell_forage` for `hay`/`silage`; verify lot selection, quantity units, catalog price, tested-RFV adjustment, caller-price rejection, lien gate, inventory consumption and cash posting. `sell_spot` is not assumed to handle hay.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `sell_forage` | `markets.ts:631` | source-verified | pass |
| Effective | provenance crop preferred | `markets.ts:772-778` | source-verified | pass |
| Effective | RFV adjustment | `markets.ts:733-754` | source-verified | pass |
| Effective | caller price ignored | `markets.ts:636`, `797-799` | source-verified | pass |
| Effective | lien gate | `lienSaleGuard` (`markets.ts:695-705`) | source-verified | pass |
| Settled | inventory consumed once | `sellSpotLot` (`markets.ts:800-810`) | source-verified | pass |
| Observable | wet-bale block | `forageLotSaleBlockReason` (`markets.ts:719-726`) | source-verified | pass |
| Effective | lot selection without `lotId` | `markets.ts:664-668` | source-verified | **defect H-03** |

## Per-stage trace

- **Tool/schema:** `sell_forage` takes `product` (`hay|silage`), `quantityKg`/`quantity`, optional `lotId` (`markets.ts:639-651`).
- **Registration/availability:** markets domain, phase `M/A/E` (`markets.ts:634`).
- **Handler:** validates product, quantity and lot (`639-679`); checks holds (`680-694`), lien (`695-705`), contract review (`706-718`) and wet-baling risk (`719-726`).
- **Engine mutation:** `sellSpotLot` consumes the lot and credits cash (`800-810`).
- **Scheduler/Night caller:** none required for sale.
- **Persisted state/invariants:** inventory quantity decreases exactly once.
- **Observation/alert:** specific rejection codes (`INVENTORY_SHORT`, `SALE_REQUIRES_LIEN_RELEASE`, `WET_BALING_COMBUSTION_RISK`).
- **Ledger/NAV:** cash posts once; NAV drops by the sold lot value.
- **Source symbol**: `sellSpotLot` (`markets.ts:800`).
- **Evidence class:** source-verified.

## Result

The sale prices from catalog + tested RFV + spoilage and ignores caller prices. The previously cited F23-01 (caller cropId used for certification) does **not** reproduce: provenance is preferred (`772-778`). One Low lot-selection issue remains (H-03).
