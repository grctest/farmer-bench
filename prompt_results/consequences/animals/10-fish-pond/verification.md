# Verification — fish pond

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. All claims below are source-derived.

## Source checks

- Read the current prompt, `prompts/consequences/README.md`, non-test `lat.md/*.md` (livestock, livestock-systems, agent-readiness, remediation-state, code-quality-improvements, tool-catalog, tool-plumbing, tools, navigation), root `README.md` and `CHANGELOG.md`.
- Read `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/animals.ts`, the fish registry dispatchers, lender, market-sale, apiary-quality (honey-gate exclusion), ledger, and scoring modules before consulting prior reports.
- Prior `prompt_results/` reports treated as historical only.

## Symbols verified

- `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#ClosedAnimalIdSchema`; `src/farmbench/catalog/animals.ts#parseAnimalCatalog`
- `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `#AquacultureState`, `#POND_CAPITAL_CENTS_PER_ACRE`, `#FINGERLING_COST_CENTS`, `#FISH_FEED_CENTS_PER_FINGERLING`, `#FISH_GROWTH_DAYS`, `#FISH_LB_PER_FINGERLING`, `#FISH_CENTS_PER_LB`, `#FISH_PROVISIONAL_PRICE`, `#fishProvisionalPrice`, `#MAX_FISH_PONDS`, `#MAX_FINGERLINGS_PER_ACRE`, `#FISH_DAILY_MORTALITY_RATE`, `#POND_WATER_L_PER_ACRE_DAY`, `#POND_CARE_COST_CENTS`, `#POND_AERATE_COST_CENTS`, `#POND_OXYGEN_ALERT_PCT`, `#POND_DISEASE_ALERT_PCT`, `#POND_MORTALITY_DISPOSAL_CENTS_PER_FISH`, `#POND_RESIDUE_LB_PER_FISH`, `#FISH_GRADE_HEALTH_THRESHOLDS`
- `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#careForFishPond`, `#pondActionInSeason`, `#pondWaterDeliveredL`, `#pondDroughtSeverity`, `#pondOxygenPct`, `#pondDiseasePressure`, `#aerateFishPond`, `#treatFishPond`, `#repairFishPond`, `#advanceAquacultureNight`, `#fishGrade`, `#fishPondStatus`, `#createFishHarvestWorkOrder`, `#harvestFishPond`, `#sellFish`, `#FISH_GRADE_MULTIPLIER`, `#FISH_GRADE_MULTIPLIERS`
- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (pond build/stock/care/harvest/sell/status dispatchers)
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_MULTIPLIERS`; `src/farmbench/engine/lender.ts#fishLienSaleGuard`
- `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote` (helper-only; see finding FP-02)
- `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` (honey-only; correctly not transferred to fish)
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `#pondStructureConditionCents`

## Year-boundary and replay assertions (source-derived)

- `advancePhase` performs no silent reset of pond condition, residue, `installedYearIndex`, `stockedYearIndex`, growth days, water stamps, oxygen, disease, worst-death stamps, mortality debt, or lot grade.
- Duplicate care, aeration, treatment, harvest completion, sale, and replay are single-posted through same-day stamps and persisted ids; `ALREADY_CARED`, `ALREADY_AERATED`, and `ALREADY_TREATED` refusals verified.
- Carry-over ponds may finish grow-out next season under the same season gate; fresh cycles respect stocking and field-ownership gates with no id or grade laundering.

## Run identity

Seeds 1, 2, 3; standard ruleset; `herd` detail; baseline perturbation; full observability; 365-day horizon (730-day reasoning for carry-over). Runtime not re-probed.

## Unverified items

- Exact seeded Night-draw probabilities, weather draws, and RNG streams (acknowledged but not executed).
- UI rendering of pond notices beyond the engine payloads and enabling-tool maps traced here.
- Pond-fire consequences (confirmed absent; recorded as finding FP-01) and persisted spill contamination (quote helper-only; recorded as finding FP-02).
