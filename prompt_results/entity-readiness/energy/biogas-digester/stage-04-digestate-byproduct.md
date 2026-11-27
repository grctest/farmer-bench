# Stage 04 — Digestate byproduct — biogas digester

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: product id and rates | `engine/diversified-enterprises.ts#DIGESTATE_PRODUCT_ID:287, #DIGESTATE_KG_PER_HEAD_PER_SEASON:288, #DIGESTATE_VALUE_CENTS_PER_KG:289` |
| source-verified: lot minting | `engine/diversified-enterprises.ts#settleBiogasRevenue:1065-1073` |
| source-verified: apply once into soil | `engine/diversified-enterprises.ts#applyDigestate:1092` |
| source-verified: sale gate now has live caller | `engine/market-system.ts:1118` |

## Full implementation trace

**Public tool/action.** `apply_digestate` (`diversification.ts:448`) with a field id; no caller quantity or value.

**Engine mutation.** `settleBiogasRevenue` mints `DIGESTATE-<id>-<year>` with integer kg = max(1, head × 10) and value = kg × 2¢. `applyDigestate` refuses an energy field, a same-day duplicate (`ALREADY_APPLIED`), a missing lot (`NO_DIGESTATE_INPUT` → tool `INVENTORY_SHORT`), consumes `min(lot, round(acres))` kg via `consumeInventoryQuantity`, posts inventory↔fertilizer and writes N plus residue to the field.

**Sale outlet.** `byproductSaleGate` flags `digestate` `NOT_SELLABLE` with `apply_digestate`; current live caller is `engine/market-system.ts#1118` (prior report naming only `market-channels.ts` is stale).

**Invariants.** Inventory quantity and ledger postings are bounded by the shared invariants.

## Conclusion

The byproduct is a real, integer, caller-proof lot consumed into soil once. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
