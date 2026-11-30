# Gate 08 — Valued and refused correctly (strawberry)

Provisional lots sell only at their haircut book value under the same grade and lien truth; no caller label removes the haircut or routes through a weaker outlet.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | `sell_perennial_fruit` settles at recorded book value; no caller price argument exists | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` |
| Registration/availability predicate | Refused `sample` grade returns `QUALITY_REFUSED`; lien lots return `SALE_REQUIRES_LIEN_RELEASE` | `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES`, `#FRUIT_QUALITY_REFUSAL_CODE`, `#lienSaleGuard` |
| Handler | Haircut derives from register tolerance via `findSource`, fallback 50, never a caller argument | `src/farmbench/engine/perennial-blocks.ts#fastBearingProvisionalHaircutPct`, `src/farmbench/catalog/source-register.ts#findSource` |
| Engine mutation | Harvest stamps provisional tags and haircut value immutably on the lot | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` provisional branch |
| Scheduler/Night caller | No scheduled regrading, haircut removal, or value adjustment found | Searched engine paths; none found |
| Persisted state | Lot carries `provisional`, constant id, haircut pct, and unhaircut value for audit | `InventoryLotState` provisional extension in `src/farmbench/engine/perennial-blocks.ts` |
| Observation/alert | Sale result re-discloses provisional flags, constant id, haircut pct, and unhaircut value | `#sellPerennialFruitLot` provisional data payload |
| Recovery action | Refused lots exit only through paid disposal at 2,500c to losses with no revenue | `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot` |
| Buyer/disposal gate | Flower bunch lots are refused at the fruit outlet with `FLOWER_BUNCH_ONLY` | `src/farmbench/engine/perennial-blocks.ts#FRUIT_FLOWER_LOT_CODE` shared bushel-only gate |
| Ledger/NAV settlement | Sale posts haircut revenue once; unhaircut value never enters any posting | `#sellPerennialFruitLot` revenue equals `lot.valueCents` |

Verdict: Fully functional
Evidence class: source-verified.
