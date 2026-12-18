# Stage 4 — Night write

**Question:** does `advanceLayerProgramNight` post the egg lot once, with shell quality from feed and health?

**Answer:** Not literally. `advanceLayerProgramNight` is a **phase clock**, not a lot writer: it flips rearing→laying, clears a completed molt and advances broiler age. The egg lot is booked by a separate collection action (or the automation collector) drawing from `productUnits` that the daily livestock tick accrued using the lay multiplier. The suspected dead/advisory seam — a multiplier displayed but not applied — is **absent**: the multiplier is applied to the accrual.

## What works (source-verified)

- `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`:520`) calls `advanceLayerProgramNight(next, clock)` at `:538`, after `advanceHatcheryNight` and before `advanceSpeciesChoresNight`. `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (`:818–902`) transitions `rearing → laying` at `PULLET_REARING_DAYS=126`, clears `moltDay`/`moltYearIndex` after `MOLT_RECOVERY_DAYS=45` while restoring +4 shell points, and updates broiler `daysSinceBirth`. It never posts inventory or a ledger entry.
- The **accrual** is the multiplier-bearing step: `src/farmbench/engine/livestock-tick.ts#tick` (`:1589–1612`) calls `productUnitsPerHead`, which for layers includes `layerCycle.multiplier` (`src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead:566–575`); the value is spread across the four daily phases by the `÷4` divisor and added to `herd.productUnits`.
- The **lot write** happens once per herd/day:
  - `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` `collect` route (`:1532–1536`, `:1985–2032`) draws from `productUnitsByProductId`/`productUnits`, applies `collectableFloorEggUnits`, and creates a lot with id `…<year>-<day>`, so a repeat cannot mint a second lot.
  - `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` `collect_eggs` branch (`:351–449`) likewise draws only accrued units, caps dozens at `layingHead * 0.08`, refuses `WITHDRAWAL_BLOCKED`, clears the floor-egg seams, and posts one `EGG-CHORE-<herd>-<year>-<day>` lot. Chore collection requires `register_species_detail` and 700 cents; the alternative `manage_livestock action=collect` needs only a layer herd.
  - `src/farmbench/engine/automation-effects.ts#autoEggCollection` (`:219–348`) collects `min(productUnits, head * AUTO_EGG_DOZENS_PER_HEAD * 12)` — the 0.08 cap is above the 0.85/head lay rate, so it does **not** bypass photoperiod — and writes one `AUTO-EGG-…-<year>-<day>` lot with a once-per-day id guard.
- Grade is stamped at collection from persisted shell truth: `src/farmbench/engine/species-husbandry.ts#eggChoreGrade` (`:92–113`) and `src/farmbench/tools/livestock/registry-livestock.ts#eggLotGrade` (`:1157–1178`) return `B` when batch-weighted `shellQualityPct < 80`, otherwise `A` or `free-range A` from housing; floor contamination forces `contaminated`/quarantine.
- Grade and cold chain reach cash: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`:476`, `:651–683`) feeds the lot grade to `market-sale-paths.ts#settledLotPriceCents` (`:476`) using `grade-discounts.ts#GRADE_DISCOUNTS` (A 0, free-range A 0, B 0.10, C 0.28), then applies `eggShellQualityMultiplier` (`:260–307`, shell <100 down to a 0.5 floor, contamination floor) and the housing premium (`:313–327`). `src/farmbench/engine/scoring.ts#collectRawSums` (`:771–775`) folds `lot.valueCents` into NAV and `computeNav` (`:1032`) carries it into both bases; the forced basis applies the 0.85 inventory haircut (`scoring.ts:1055`).
- Cold-chain and floor-egg degradation are live: `species-husbandry.ts#EGG_SAFE_STORAGE_TEMP_C = 7`, `EGG_WARM_HAIRCUT_DAYS = 7`, `EGG_WARM_SPOIL_DAYS = 14`, `EGG_STALE_DAYS = 21` (`:64–70`); `poultry.ts#floorEggDegradationFor` (`:735`) and `observe-alerts`/`species-husbandry` night passes degrade uncollected eggs once per Night.

## Gaps

- **Prompt expectation vs code:** `advanceLayerProgramNight` does not post the lot. The accurate chain is Night tick accrual → agent/automation collection → lot. An agent that only calls `manage_poultry` and never collects has accrued `productUnits` but no saleable inventory; `poultryNextActions` and `eggLay.enablingTool` are the only nudge.
- **Shell quality is not fed by feed or health.** Across `src/`, `shellQualityPct` is written only at registration (100), placement (96), forced molt (−6, floor 60) and molt recovery (+4). Ration, health and heat change *quantity* through `herdDiscipline#yieldMultiplier` (`livestock-tick.ts:855–919`), never the shell grade. The prompt's "shell quality from feed and health" is therefore only half-wired.
- The collection lot's `valueCents` is flat `dozens * EGG_CENTS_PER_DOZEN` (320¢, `catalog/data/products/livestock.json:6–12`) regardless of grade; grade changes cash at sale but not the book value carried in NAV. This is consistent with `lat.md/enterprise-economics.md#Chains and sale paths` ("booked value is only a cost basis"), but it means an aged/downgraded lot is not written down until sold.
- Lots are herd-aggregate; a multi-batch flock loses batch identity at collection even though `layerProductionFactor` weights batches separately.

## Fix

- Either add the once-per-night egg-lot writer to `advanceLayerProgramNight` (and have the collect chore/automation book against it), or correct the docs/prompt to describe the accrual-then-collect chain explicitly; keep the existing once-per-day lot ids.
- Drive `shellQualityPct` from a persisted ration-calcium/health/heat seam in the Night tick (`src/farmbench/engine/poultry.ts#advanceLayerProgramNight`), so feed and health can actually move grade, and keep the stamp on the lot.
- Add a grade/cold-chain write-down to `lot.valueCents` (or a NAV bucket) if degraded inventory should be marked before sale; otherwise document the cost-basis policy in `lat.md/livestock-systems.md#Egg grading, cold chain and guardian-dog readiness`.
- Stamp `sourceBatchIds` on the lot for multi-batch herds.

## Evidence

source-verified. No runtime probe (per instruction). Prior report's claim that `advanceLayerProgramNight` books the lot is **not** supported by current source; see "Resolved since prior audit" in `findings-and-fixes.md`.
