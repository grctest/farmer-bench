# Gate 08 — Valued and refused correctly (cherry)

Fruit lots and block salvage settle on the same quality, grade, and lien truth; no caller label upgrades a lot and no weak outlet launders it.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | `sell_perennial_fruit` settles at recorded book value; no caller price argument exists | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` |
| Registration/availability predicate | Refused `sample` grade returns `QUALITY_REFUSED`; lien lots return `SALE_REQUIRES_LIEN_RELEASE` | `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES`, `#FRUIT_QUALITY_REFUSAL_CODE`, `#lienSaleGuard` |
| Handler | Unit price derives from lot value over quantity; non-safe-integer values reject | `INVALID_SALE` guards in `#sellPerennialFruitLot` |
| Engine mutation | Grade derives from quality factor at harvest; harvest-time grade is immutable thereafter | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` grade bands and factors |
| Scheduler/Night caller | No scheduled regrading or value adjustment found | Searched engine paths; none found |
| Persisted state | Lot id, product, quantity, unit, value, and grade persist on the inventory lot | `FRUIT-<fieldId>-<year>` lot shape in `#harvestBlock` |
| Observation/alert | Sale result discloses lot id, crop, quantity, unit price, revenue, and grade | `#sellPerennialFruitLot` data payload |
| Recovery action | Refused lots exit only through paid disposal at 2,500c to losses with no revenue | `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot` |
| Buyer/disposal gate | Flower bunch lots are refused at the fruit outlet with `FLOWER_BUNCH_ONLY` | `src/farmbench/engine/perennial-blocks.ts#FRUIT_FLOWER_LOT_CODE` shared bushel-only gate |
| Ledger/NAV settlement | Sale posts cash debit against `crop_sales` credit; disposal posts losses against cash | `#sellPerennialFruitLot` and `#disposePerennialFruitLot` ledger pairs |

Verdict: Fully functional
Evidence class: source-verified.
