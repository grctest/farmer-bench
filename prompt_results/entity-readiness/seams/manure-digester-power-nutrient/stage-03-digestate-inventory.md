# Stage 3 - Digestate as inventory

The digestate lot carries a real quantity and value, reaches NAV once, and is
refused as a saleable lot by every owned sale outlet inspected.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Lot shape | `productId: 'digestate'`, `quantity` kg, `unit: 'kg'`, `valueCents` | source-verified `diversified-enterprises.ts:1317-1325` |
| NAV inclusion | inventory bucket sums `lot.valueCents` once | source-verified `src/farmbench/engine/scoring.ts:805-812`, `:924` |
| NAV reach | one lot per settlement, booked once behind the settlement once key | source-verified `diversified-enterprises.ts:1238-1271` |
| Sale gate | `byproductSaleGate('digestate')` -> `NOT_SELLABLE`, `enablingTool: apply_digestate` | source-verified `diversified-enterprises.ts:304-327` (`:318-325`) |
| Night limit/spot fill | gate checked before pricing | source-verified `src/farmbench/engine/market-system.ts:1551-1560` |
| `sell_direct` channel | gate checked on the crop argument | source-verified `src/farmbench/tools/registry/market-channels.ts:475-486` |
| Specialty market | gate checked on `lot.productId` | source-verified `src/farmbench/tools/registry/markets-specialty.ts:915-926` |
| `sell_spot` | no digestate quote exists; a mismatched lot is refused inside the handler's catch as `INVALID_SALE` | source-verified `src/farmbench/tools/registry/markets-tool-sell-spot.ts:137-143`, `:753-772`, `:972-979`; `src/farmbench/engine/markets.ts:940-1000` |
| Contract delivery | selects lots by `lot.productId === contract.cropId` | source-verified `src/farmbench/engine/marketing-contracts.ts:1146-1152` |
| Relabel path | no inventory writer mutates an existing lot's `productId`; consumers only decrement/remove by id | source-verified `src/farmbench/engine/storage-logistics.ts:885-931` and the 17 producing modules |
| Status read | `digesterStatus.digestateLots` (id, quantity, value) | source-verified `diversification.ts:512-538` |

## Trace

`settleBiogasRevenue` appends the lot (`diversified-enterprises.ts:1317-1325`).
`computeNav` adds `valueCents` to the inventory bucket exactly once per lot
(`scoring.ts:805-812`), so the coproduct is an asset, not a second cash credit.
Each owned sale outlet that could realise a lot refuses digestate with
`NOT_SELLABLE` before pricing (`market-system.ts:1551`, `market-channels.ts:475`,
`markets-specialty.ts:915`); spot cannot price it and refuses a product/crop
mismatch inside the handler's error envelope. Because lots are only produced
with a fixed `productId` and no tool rewrites a lot's `productId`, relabelling
to a grain id is not reachable.

## Gates

- Exposed: **pass** - the lot is ordinary persisted state and is disclosed by
  `get_enterprise_status`.
- Reachable: **pass** - created by stage 2.
- Executed: **pass** - single-writer append.
- Effective: **pass** - NAV counts it once; the inspected outlets refuse the
  sale. Residual risk: the docs claim *every* owned path
  (`enterprise-economics.md:69`); the outlets above were inspected, not
  exhaustively enumerated.
- Observable: **pass** - `digesterStatus.digestateLots`.
- Durable: **pass** for a single lot. Caveat: after a digester retire + rebuild
  in the same year a second lot with the *same id* can be appended (F1), and
  `consumeInventoryQuantity` then adjusts or removes every lot with that id
  (`storage-logistics.ts:885-931`), silently destroying one lot's value.
