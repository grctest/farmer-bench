# Verification - swine

## Method

Source-first audit of the current tree (`plans/`/`deferred/` not read). Verified in this session:

- Catalog: swine 0-100 (0-8 sows), 30,000c/head; `HERD_CAPACITY_CAPS`/`HERD_HOUSING_CAPS` 100; `MAX_SOW_HEAD` 8.
- Facilities: `facility_swine_finisher_small` 1,000, `facility_swine_finisher_commercial` 2,400, `facility_swine_nursery_standard` 3,500, with purchase-time capacity checks.
- Ration card (four required components, silage single substitute) and the incomplete/substitute multipliers.
- `BREEDING_WINDOWS.sow = 240 d / 2.5 / 114`; `REPRODUCTION_CURVES.sow = 114 d / 160 d interval / 10 piglets`.
- `SWINE_REPORTABLE_PATHOGENS = ['asf','prrs']`; `asfSwine = { standstillMiles: 3, traceBackLockDays: 30 }`; sale-gate standstill.
- `feedHazardHealthFactor` arithmetic; treatment/withdrawal; disease advance; quarantine days.
- Growth curve 1.5/7/140 kg, 120 d, FCR 3, replacement 0.4, lifespan 900.
- Pork 75c/lb and piglet 5,000c/head; `swineCarcassGrade`; transport welfare symbol.
- Mortality baseline 0.0003, deadstock rejection, manure accounting and invariants.

## Not verified

- Runtime behaviour and profitability (no probe).
- Disposal work path (SW-F06).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited and nothing was inferred from unreadable files.

## Enhancement pass

Re-verified in current source this pass:

- SW-F02 (corrected): `daysSinceBirth: 0` at `src/farmbench/engine/livestock-breeding.ts:334`; sow interval stamp `:336-341`; farrowing interval gate `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:295-319`; 240-day readiness gate `:320-371`; `BREEDING_WINDOWS.sow` `livestock-breeding.ts:46`; `REPRODUCTION_CURVES.sow` `livestock-growth.ts:401-406`.
- SW-F04 (confirmed): facilities `src/farmbench/catalog/data/animals/animals.json:169-205`; species caps `registry-livestock-sales.ts:1500-1509`, `livestock-constants.ts:56-65`; cap checked before structure `registry-livestock-sales.ts:1735-1781`.
- SW-F05 (confirmed): `livestock-cohorts.ts:1553-1595`; generic cohort validation `invariants-advanced-systems.ts:332-349`; `sowHead` writers `registry-livestock-sales.ts:1804-1805`, `:2027-2032`, `:2060-2062` and invariant `invariants-livestock.ts:336-342`.
- SW-F03 (corrected): `createLivestockSystem` at `livestock.ts:368`, registered at `systems.ts:194`; acquisition owner `registry-livestock-sales.ts#buyLivestock`.
- SW-F06 (invalidated): animal-care `dispose` task `src/farmbench/tools/registry/animal-care.ts:683-711`, `:1710`; mortality records it `registry-livestock.ts:2958`; compounding `livestock-husbandry.ts:1524-1638`, notice `:1788`; deadstock sale rejection `livestock-sale-gate.ts:609-619`.

Grep/read queries used (repository-wide): `createLivestockSystem`, `advanceHerdGestation|daysSinceBirth: 0|BREEDING_WINDOWS`, `sowHead`, `SPECIES_GROWTH_CURVES`, `MAX_SOW_HEAD|COPPER_TOXIC_MG_PER_HEAD|WOOL_KG_PER_HEAD`, `dispose|rendering|burial|compost`, plus direct reads of `livestock-breeding.ts`, `livestock-growth.ts`, `livestock-cohorts.ts`, `livestock-constants.ts`, `livestock-husbandry.ts`, `livestock.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-reportable.ts`, `livestock-sale-gate.ts`, `invariants-livestock.ts`, `invariants-advanced-systems.ts`, `registry-livestock-sales.ts`, `registry-livestock-husbandry.ts`, `registry-livestock.ts`, `animal-care.ts`, `animals.json`, `products/livestock.json`.

Could not re-verify: any runtime outcome, farrow-to-finish seed result or profitability - no dispatcher probe is authorised; runtime not re-probed.

Evidence-class summary for the enhancement pass: source-verified for all finding dispositions; no committed-artifact or runtime-probed evidence was added.
