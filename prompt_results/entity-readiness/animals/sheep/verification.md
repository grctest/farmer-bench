# Verification - sheep

## Method

Source-first audit of the current tree (`plans/`/`deferred/` not read). Verified in this session:

- Catalog row and caps: sheep 8-80, 25000c/head, 2 kg feed, 5 L water, 1 kg manure; housing cap 80.
- Ration card with `forbidden: ['mineral-mix']` and the `FORBIDDEN_COMPONENT` path; copper constants (`COPPER_TOXIC_MG_PER_HEAD = 50`, cattle mineral copper) and `assessCopperPoisoning`.
- `BREEDING_WINDOWS.ewe = 240 d / BCS 2.5 / 147 d`; litter accumulator 1.5.
- Annual shear gate (`woolLastShearYearIndex`), `WOOL_KG_PER_HEAD = 3.5`, `woolGradeForHerd` from persisted fleece state.
- Flystrike risk 0.4 unshorn vs 0.15 shorn; shear relief consumed by the tick.
- Product prices wool 113c/lb and lamb 180c/lb.
- Shared sale gate, manure accounting, mortality and invariants.

## Not verified

- Runtime behaviour and profitability (no probe).
- Ram EPD -> lamb consequence (SH-F04).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited and nothing was inferred from unreadable files.

## Enhancement pass

Re-verified in current source this pass:

- Catalog identity and caps: `animals.json:78-94` (sheep 8-80, 25000c/head, 2 kg feed, 5 L water, 1 kg manure); `HERD_CAPACITY_CAPS.sheep = 80` (`registry-livestock-sales.ts:1500-1509`); `HERD_HOUSING_CAPS.sheep = 80` (`livestock-constants.ts:56-65`); minimum 8 (`registry-livestock-sales.ts:1517-1522`).
- SH-04: `housing.ts:286-299` `getHousingGuide` returns only the static matrix; no proposed-paddock rest/THI/strike dry-run.
- SH-F02: `livestock-cohorts.ts:1656-1688` herd-level cull read; generic cohort validation `invariants-advanced-systems.ts:332-349`; no head-sum invariant.
- SH-08 (corrected): `livestock-cohorts.ts:1658` (`aged = age >= 2190`), `:1664`, `:1677`, `:1683`; curve constant `livestock-growth.ts:87-98`.
- SH-F03 (corrected): `createLivestockSystem` exists at `livestock.ts:368`, registered at `systems.ts:194`; acquisition owner `registry-livestock-sales.ts#buyLivestock`.
- SH-F04 (invalidated): `sireEpdHerdProjection` `livestock-cohorts.ts:1255-1290`, consumed at `livestock-tick.ts:1715` and `observe-alerts.ts:3168`; per-head EPD at `livestock-cohorts.ts:669`; sire birth-weight EPD at `:1312-1318`; `selectionIndex` `livestock-genetics.ts:238-253`.
- NEW-01: `daysSinceBirth: 0` on calving `livestock-breeding.ts:334`; rebreeding gates `registry-livestock-husbandry.ts:271-291`, `:320-371`; `advanced-reproduction.ts:104`; `BREEDING_WINDOWS.ewe` `livestock-breeding.ts:44`; `REPRODUCTION_CURVES.ewe` `livestock-growth.ts:395-400`.

Grep/read queries used (repository-wide): `createLivestockSystem`, `selectionIndex\(|sireEpdHerdProjection\(|epdGrowthMultiplier\(`, `advanceHerdGestation|daysSinceBirth: 0|BREEDING_WINDOWS`, `WOOL_KG_PER_HEAD|woolLastShearYearIndex|MAX_SOW_HEAD|COPPER_TOXIC_MG_PER_HEAD|COPPER_MG_PER_KG_CATTLE_MINERAL`, `SPECIES_HEAT_RECOVERY_SHARE|SPECIES_FLY_RISK|REPRODUCTION_CURVES|swine_finish|fleeceConditionGrade`, `getHousingGuide|dryRun|dry_run`, plus direct reads of `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-genetics.ts`, `livestock-growth.ts`, `livestock.ts`, `livestock-ration.ts`, `housing.ts`, `registry-livestock-husbandry.ts`, `registry-livestock-sales.ts`, `advanced-reproduction.ts`, `animals.json`, `products/livestock.json`.

Could not re-verify: any runtime outcome, seed-specific lambing/wool result or profitability - no dispatcher probe is authorised; runtime not re-probed.

Evidence-class summary for the enhancement pass: source-verified for all finding dispositions; no committed-artifact or runtime-probed evidence was added.
