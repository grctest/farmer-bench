# Sugar beet verification

## Method

- Source-first audit of the current tree. lat CLI unavailable, so I used direct reads and ripgrep.
- Read the required design docs and verified every cited symbol against source: catalog row, timing curves, phenology, crop quality, storage tool, market sale paths, grade discounts, harvest completion, agronomy night pass, field history, scheduler carry-over, markets.
- Followed each named helper to a production caller; helpers with only test callers are reported as observations.

## Evidence classes used

- **source-verified** - read directly in current source.
- **committed-artifact** - catalog JSON / lat.md docs.
- **historical** - prior prompt notes (used to avoid re-reporting resolved SB-02).
- **runtime-probed** - none.

## Sources read (exact)

- `src/farmbench/catalog/data/crops/sugar_beet.json`
- `src/farmbench/catalog/data/grain-handling.json` (sugar_beet root profile)
- `src/farmbench/catalog/data/equipment.json` (`beet_defoliator_lifter`)
- `src/farmbench/catalog/data/markets/markets.json` (coop_contract channel)
- `src/farmbench/catalog/crops.ts`, `catalog/seed-populations.ts`
- `src/farmbench/engine/crop-quality.ts`, `storage-logistics.ts`, `harvest.ts`, `harvest-moisture.ts`, `market-sale-paths.ts`, `elevator.ts`, `timing-curves.ts`, `phenology.ts`, `yield.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `agronomy.ts`, `bees.ts`, `markets.ts`, `market-system.ts`, `pests.ts`, `field-history.ts`, `specialty-contracts.ts`, `scheduler/carry-over.ts`
- `src/farmbench/tools/registry/storage.ts`, `observability.ts`, `market-channels.ts`, `markets-specialty.ts`, `markets-tool-sell-spot.ts`, `community.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry-work-order-activation.ts`

## SB-01 status

The prompt lists SB-01 as "remains High". I re-derived it from current source: the `stateFactor > 1` branch exists but is unreachable because `settledValueFactor` is never persisted on a lot. This is a regression-consistent confirmation of SB-01, not a resolved item. Exact evidence is in `findings-and-fixes.md#SB-01` and `stage-10-sale-economics-by-grade.md#SB-01 analysis`.

## Unverified claims

- All numeric runtime behaviour (GDD, gate firing, price moving cash) - not executed.
- Fahrenheit x1.8 conversion - documented, not executed.
- Rejected harvest rollback - source path read, not executed.
- Whether a frost forecast actually changes the harvest decision - behavioural, unproven.

## Probes not performed (and why)

- `bun test` / full check chain - prohibited by the task.
- Live model-provider run - prohibited.
- Fixed-seed dispatcher probe - no explicit operator authorization.

## Prior items checked

- SB-02: confirmed resolved (rootHoldingWindowStatus/harvestQualityOverlay public; postharvestProduceGrade exported) - not re-reported.
- Crop-scoped lifter + mandatory plow: confirmed live.
- `settledLotPriceCents` caller-price fix: confirmed for caller prices; the value-factor cap is a separate defect (SB-01).

## Enhancement pass

Re-verification against the current tree, source-only.

- **Re-verified:** SB-01 (settlement cap vs persisted factor), SBT-02 (`deliver_to_coop` unit gate), SBT-03 (quote unit/default profile), SBT-05 (clamp sucrose/tare decay vs storability), SBT-04 (programme terms table), plus the stage-01/02 anchors (catalog row, `SPECIALTY_CROP_IDS`, `CONTRACT_DISCOUNTED_CROPS`, `FINAL_PLANTING_DAYS`, `REPLANT_TRIGGERS.sugar_beet`, rotation interval 3 at `crop-quality.ts:1645`).
- **Could not be re-verified:** any runtime behaviour (GDD accumulation, gate firing, cash movement, clamp rot) - no run was executed. The fixed probe setup (if one is ever authorised): seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
- **Queries used:** `grep settledValueFactor`, `grep stateFactor`, `grep DEFAULT_MARKET_PRICE_UNIT|MARKET_PRICE_UNITS|sugar_beet` in `engine/markets.ts`, `grep sugarBeetStorability|rootHoldingDays`, `grep SPECIALTY_PROGRAMME_TERMS|sugar_beet|ware_potato` in `engine/specialty-contracts.ts`, reads of `market-sale-paths.ts`, `crop-completion-harvest.ts`, `community.ts`, `markets.ts`, `crop-quality.ts`, `timing-curves.ts`, `catalog/crops.ts`, `sugar_beet.json`.
- **Evidence-class summary:** source-verified for all five findings; committed-artifact for the catalog/coop channel membership; no runtime-probed claim. The only material change is the SBT-02 line range (508-516 -> 513-518); every severity and claim stands.

## Uncertainty log

- "4 C GDD base" in the prompt vs catalog `base_c: 4.4` - the 4 C is the soil gate.
- Sugar-beet pollination sensitivity row exists in `bees.ts:639` but the catalog has no pollination effect; neutral for a root crop.
- Bolt-heat analogue for `predictedFloweringDayFor` not located.
- Market quote unit `bu` vs tonne lots is latent, currently masked by channels not declaring a unit.
