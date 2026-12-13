# Stage 7 - Cost, profit and repeatability

Do mineral purchases, inventory consumption, veterinary bills, condition/survival changes and terminal herd NAV support a second dosing cycle, and is that technically and economically viable?

Evidence class: **source-verified mechanics only**. **No 365-day run was executed**; no seed, NAV or profitability claim. Economic viability: **not established**.

## Source-verified economics

| Item | Value | Exact symbol |
| --- | --- | --- |
| Mineral purchase | catalog `mineral-mix` 200 c/kg, `sheep-mineral` 240 c/kg | `src/farmbench/catalog/data/products/feed.json` |
| Daily need | 0.02 kg/head/day | `src/farmbench/engine/livestock-nutrition.ts#MINERAL_KG_PER_HEAD_DAY` |
| Copper vet cost | base + per-head cents | `#COPPER_POISONING_VET_BASE_CENTS`, `#COPPER_POISONING_VET_PER_HEAD_CENTS` |
| Withdrawal | 28 days | `#COPPER_TOXICITY_WITHDRAWAL_DAYS` |
| Dosing cap | 100 head stamped | `#COPPER_DOSING_PER_HEAD_CAP` |
| Deficiency effect | health penalty scales with real flags | `#deficiencySeverity` |
| NAV | herd value reduced by head loss on poisoning | `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` |

## Assessment

The cycle is repeatable: purchase -> dose -> Night consumption -> deficiency clearing -> withdrawal -> sale. The economics are dominated by the copper mismatch: one cattle-mineral dose to sheep costs the vet fee, kills a share of the flock and opens a 28-day withdrawal, while `sheep-mineral` (240 c/kg vs 200) avoids all of it. F1 means that above 100 head the sale block is only partial under individual detail, which is an economic leak (unsafe head can be sold) rather than a cost. No profitability conclusion is possible from source; a fixed-seed 365-day `realism_v1` run would be required.
