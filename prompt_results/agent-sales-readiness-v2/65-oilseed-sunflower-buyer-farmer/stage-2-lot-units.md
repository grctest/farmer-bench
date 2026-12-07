# Stage 2 — Oilseed lot units

Does the harvest path convert biological yield into pounds and bushels via `oilseedLbPerBushel`, and does the lot retain a pounds-denominated value?

**Result: works.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Harvest lot unit is the stand yield unit (`lb`) | `harvestToInventory` call `unit: stand.yieldUnit` | src/farmbench/engine/crop-completion-harvest.ts:1331 | source-verified |
| Harvest requires base price unit to equal stand yield unit | `applyHarvestCompletion` guard | src/farmbench/engine/crop-completion-harvest.ts:420-422 | source-verified |
| Lot value per unit is the catalog 25¢/lb basis times settled factor minus dockage | `valueCentsPerUnit` | src/farmbench/engine/crop-completion-harvest.ts:1356-1360 | source-verified |
| Bin-capacity check converts pounds to bushels via `oilseedLbPerBushel` | `expectedLotBushels` | src/farmbench/engine/crop-completion-harvest.ts:454-460 | source-verified |
| Combine dockage is computed per bushel then converted back to the lot unit | dockage conversion | src/farmbench/engine/crop-completion-harvest.ts:790, 839-856 | source-verified |

## Trace notes

The harvest path keeps the lot in pounds, carries a per-pound value basis (25¢), and uses the catalog test weight only for bushel-based capacity/dockage math, converting the dockage back onto the pound unit before deducting it. This is the correct direction of conversion and is the model the sale path should mirror.
