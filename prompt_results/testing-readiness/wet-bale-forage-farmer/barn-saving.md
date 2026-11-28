# No free barn saving

**Docs:** `lat.md/crops.md#Forage enterprise`, `lat.md/scoring.md#NAV and outcomes`. **Source:** `engine/forage.ts:465-475,510-526`, `engine/scoring.ts:540-543`, `engine/storage-logistics.ts:481-510`. Evidence `S`.

## Intended behaviour

Avoiding barn cost must be offset by spoilage and replacement-feed cost, in both NAV and P&L.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Spoilage hits NAV | `scoring.ts:540-543` values forage lots from quantity × value, so loss reduces NAV `S` | guarded |
| Spoilage P&L | Routine spoilage calls `consumeInventoryQuantity` but posts no ledger loss; only combustion posts `losses`/`inventory` (`forage.ts:473-475` vs `:510-526`) — **F-1 (Medium)** | gap |
| Replacement feed | The barn-saving offset is realized as reduced on-farm `hay` inventory, not a dedicated ledger line — **F-3 (Low, documentation)** | note |

## Verdict

**PARTIAL** — field storage is not free in NAV, but the P&L posting is missing; two open findings F-1 and F-3.
