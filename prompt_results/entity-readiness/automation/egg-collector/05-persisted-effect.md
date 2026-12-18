# Stage 5: Effect on persisted state

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | No new tool: the effect is reached through the Night rule/asset loop; the produced lot is read by `get_inventory` and sold by `sell_product`. |
| Reachable | PASS | `applyAutomationEffect('egg_collector')` is selected only for a serviced, powered, bound collector; layer herds with head > 0 are read from state. |
| Executed | PASS | `autoEggCollection` mutates `livestock[].productUnits`, floor-egg stamps, `inventory` and `ledger` - it is not a notice-only branch (`AUTOMATION_ASSET_EFFECTS.egg_collector = 'night_effect'`). |
| Effective | PASS | The lot's quantity and value derive from persisted `productUnits`, head and the catalog egg price; no caller label is involved. |
| Observable and recoverable | PASS | `AUTOMATION_EGGS_COLLECTED` (and `AUTOMATION_EGGS_CONTAMINATED` with `enablingTool: dispose_contaminated_eggs`) notice; lot visible in inventory; herd detail shows reduced units. |
| Settled and durable | PASS | Lot id is day-scoped and replay-safe; product buckets and head stay valid under `assertLivestock`; cash unchanged by the posting. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | Night-only effect; downstream reads: `get_inventory` (`get_inventory` read tool), `sell_product` (`product: 'eggs'`, `quantity`/`qty`), `dispose_contaminated_eggs` (`lotId`). |
| Registration/availability | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` switch case `egg_collector`; caller `automation.ts#executeAutomationAsset`. |
| Handler | `src/farmbench/engine/automation-effects.ts#autoEggCollection(state, clock, linkedId?)`. |
| Engine mutation | `scopedHerds(state, linkedId, herd => herd.speciesId === 'layer' && herd.head > 0)`; lot id `AUTO-EGG-${linkedId ?? 'all'}-${yearIndex}-${day}` with an early return when it exists; per herd `take = collectableEggUnits(min(floor(productUnits), floor(head × 0.08 × 12)), nightDeducted ? 0 : brokenPct)`; herd patch `productUnits -= take`, `floorEggAgeDays: 0`, `floorEggBrokenPct: 0`, `floorEggContaminationPct: 0`, `broodyHead: 0`; `valueCents = round(collected / 12 × EGG_CENTS_PER_DOZEN)`; `postLedgerEntry('Automated egg collection', inventory debit / livestock_sales credit)`; appends the egg lot with origin, grade `A` or `contaminated` (+ quarantine, hazard assay, contamination share) and `storageQuality`. |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem` -> `automation.ts#runNightAutomations` -> `#executeAutomationAsset` -> `applyAutomationEffect`. |
| Persisted state/invariants | `state.inventory` (new lot), `state.livestock` (units and floor-egg stamps), `state.ledger`; herd fields bounded by `assertLivestock` (product buckets, non-negative reserves), lot fields by the inventory checks; cash is untouched. |
| Observation | `AUTOMATION_EGGS_COLLECTED` / `AUTOMATION_EGGS_CONTAMINATED` notices; `get_inventory` lot row; `get_species_status` herd detail; `sell_product` reads the lot. |
| Ledger/NAV settlement | Ledger: `inventory` debit / `livestock_sales` credit at base value. NAV: the lot is valued in the `inventory` bucket (held 0.85 forced haircut); the herd's `productUnits` is not a NAV input, so converting units to a lot moves production into the valued bucket exactly once. Sale: `sell_product` debits cash/receivables, credits the lot's book value and posts the margin to `livestock_sales` or the shortfall to `losses`. |
| Exact source symbol | `src/farmbench/engine/automation-effects.ts#autoEggCollection`, `#AUTO_EGG_DOZENS_PER_HEAD`, `#EGG_CENTS_PER_DOZEN`; `src/farmbench/engine/poultry.ts#collectableEggUnits`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`. |
| Evidence class | **source-verified**; egg price 320c/dozen and layer 0.85 eggs/head/day are **committed-artifact** (`catalog/data/products/livestock.json`, `catalog/data/animals/animals.json`). |

## Entity-specific checks

- At 200 head the cap is `floor(200 × 0.96) = 192` eggs; steady-state accrued units at Night are ~170 (0.85 × 200), so the lay rate, not the automation cap, binds. The collector therefore gathers the real daily production, not a fixed 192-egg trophy.
- `nightDeducted` is true once the floor-egg Night pass has ever stamped the herd; the pass applies breakage/contamination to the *remaining* pooled units after the collector, so the collector does not double-apply the same loss. The first Night before any stamp applies `brokenPct` itself and clears it.
- The lot's `unit` is `'egg'`, matching the sale path's `unitsPerPriceUnit = 12` for eggs, so a sale of `quantity: 120` prices ten dozen.
- Contamination is carried into the lot as grade/quarantine/hazard assay, so `lotFoodSafetyBlock` refuses it at every shared outlet until `dispose_contaminated_eggs` clears it.
- Egg cold-chain aging in `advanceSpeciesChoresNight` steps the stored grade down for warm or stale lots and names `sell_product` as the outlet; it applies to the AUTO-EGG lot because the effect stamps `storageQuality`.
- Not done: no `productUnitsByProductId.eggs` bucket update (the manual chore does it); the bucket is not written by the live layer accrual, so this is currently latent. Recorded as a note, not a finding.
- Not done: the collector does not run `layerProductionFactor` or `checkLivestockSaleAllowed` the way the manual `collect_eggs` chore does (EC-F9).

## Findings

- [EC-F9 (Low)](findings-and-fixes.md#ec-f9).
- [EC-F11 (Low)](findings-and-fixes.md#ec-f11).

Back to the [pack index](README.md).
