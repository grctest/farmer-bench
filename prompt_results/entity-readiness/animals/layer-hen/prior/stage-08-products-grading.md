# Stage 8 - Products and quality grading

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

Products are eggs, spent hens and manure, with eggs the primary daily output at
about 0.85/hen/day and a 320 c/dozen reference. The daily egg count must be
integer-converted to dozens, range eggs must carry the 1.12 premium while caged
eggs do not, and a spent-hen grade and egg grade must be persisted on the lot,
not carried as a caller label. `processorDeliveryAcceptance` (or the egg
equivalent) must apply a consistent grade/dock at every outlet, and a
heat-stressed or medicated flock must not ship a premium egg with an active
withdrawal.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `manage_livestock action=collect` (product, unit, inventoryLotId), `sell_product` (`src/farmbench/tools/registry/markets.ts`, order 81.9), `send_to_processing`, `process_livestock`, `cull_livestock`. |
| Registration / availability | `manage_livestock` and `sell_product` require a herd (or value-added inventory); `send_to_processing`, `process_livestock`, `cull_livestock` require a herd. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (1194); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (476). |
| Engine mutation | Tick accrues `productUnits` = head * (0.85/4) * yield * laying share * layer multiplier into the shared bucket every phase (`src/farmbench/engine/livestock.ts#updateLivestock`). Collect floors units (`resolveProductUnitDraw`), deducts floor-egg breakage, clears floor-egg seams, and appends an egg lot with `grade`, `storageQuality` and `origin.herdId`. Sale removes lot quantity/value and posts cash/receivable. |
| Scheduler / Night caller | `advanceSpeciesChoresNight` ages uncollected eggs, suppresses broody lay, decays litter and steps stored-lot grades on the cold chain; `advanceHerdForTick` accrues the units. |
| Persisted state / invariants | `herd.productUnits`, `productUnitsByProductId`, floor-egg seams, `broodyHead`; `inventory[].grade`, `storageQuality`, `origin`, `quarantined`, `hazardAssay`; `assertLivestock`, `assertInventorySeams`. |
| Observation | `herdDecisionProjection.eggLay` (uncollected, layingHead, multiplier, enabling chore), `poultryAlerts` shell/light alerts, `FLOOR_EGG_DEGRADED`, `EGG_COLD_CHAIN`, `EGG_STALE`, `get_species_status`, `get_food_safety_status`. |
| Ledger / NAV | Collect posts `inventory` debit / `livestock_sales` credit at catalog base; sale posts cash (or receivables) and removes lot book value, margin to `livestock_sales` (`livestockSaleBookValueEntries`). Egg lots are part of the NAV inventory bucket at `valueCents`. |
| Exact source symbols | `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`; `src/farmbench/engine/poultry.ts#layerProductionFactor`, `#collectableEggUnits`; `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`, `#eggLotGrade`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`, `#eggHousingPremiumMultiplier`, `#sellLivestockProduct`; `src/farmbench/engine/housing.ts#eggPremiumMultiplierFor`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`A` 0, `'free-range A'` 0, `B` 0.10, `C` 0.28, `contaminated` default 0.05); `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`; `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`; `src/farmbench/engine/food-safety.ts#eggLotContaminationShare`, `#lotGradeHoldQuarantineBlock`, `#disposeContaminatedEggs`. |
| Evidence class | source-verified. |

## Verified mechanics

- Units are floored to whole eggs; the lot unit is `egg`; the sale prices per
  dozen (`unitsPerPriceUnit` 12), so a dozen is one price unit and partial
  dozens price pro rata. There is no requirement that a sale be a whole dozen.
- Range premium is state-derived from the source herd's housing (or the first
  layer herd when the lot origin is missing) and applied once in
  `settlementStageMultiplier`; confinement gets 1.0. The result echoes
  `eggHousingPremium`.
- Grades are persisted on the lot at collect (shell/range label, `B` under 80%
  shell, `contaminated` when floor-egg contamination exists), and the sale takes
  the worst lot grade. A caller grade cannot upgrade.
- Cold chain steps the stored grade down (never up): warm storage 7/14 days ->
  B/C, cold storage 21 days -> B.
- Withdrawal blocks the egg sale through `livestockSaleGate` on the layer herd
  and the lot-lineage withdrawal probe. Contamination is refused at every
  outlet as `UNSOUND_LOT`; the lawful cure is `dispose_contaminated_eggs`.
- Heat stress does not lower the egg grade or the housing premium directly: it
  lowers yield (units) through `heatIntakeFactor`. A heat-stressed flock can
  still ship a premium-graded egg. That is arguably realistic (fewer eggs, same
  quality) but is a gap against the prompt's expectation.

## Defects

- Collect-minted contaminated lots are stamped `quarantined`/`hazardAssay` but
  not `eggContaminationPct`, so `dispose_contaminated_eggs` refuses them
  (`LOT_NOT_CONTAMINATED`) and the authorized cure cannot clear the hold
  (**LH-10**).
- NAV carries egg lots at full `valueCents` after a grade step-down to B/C or a
  contamination stamp; only the sale price reflects the downgrade.

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | collect/sell registered once. |
| Reachable | pass | opening herd + ration make eggs reachable. |
| Executed | pass (source) | accrual, collect and sale all mutate. |
| Effective | pass | grade, shell, housing premium, cold chain, withdrawal, contamination all change the settled cash. |
| Observable / recoverable | partial | alerts and lot fields exist; contaminated disposal is broken (LH-10). |
| Settled / durable | pass (source) | balanced postings; lot persists. |
| Repeatable / economical | partial | ~0.85/head/day at catalog 320 c/dozen; no runtime proof. |

Stage verdict: **partially functional**.

## Findings touching this stage

- **LH-10 (Medium)** - contaminated lot disposal dead-end.
- **LH-09 (Medium)** - laying share dilutes/over-counts units.
- **LH-08 (Medium)** - spent-hen pricing divergence.

## Runtime status

Not re-probed.
