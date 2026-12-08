# Findings and fixes - sheep

No runtime probe was run; all findings are source-verified or explicitly marked unverified.

| ID | Severity | One line |
|---|---|---|
| SH-04 | Medium | No pre-purchase paddock/siting/heat disclosure |
| SH-F02 | Medium | Herd-level age/head abstractions mix ewes and lambs; no sheep invariant |
| SH-08 | Low | 2,190-day lifespan is advisory (no cull reader) |
| SH-F03 | Low | Stale `createLivestockSystem` citation |
| SH-F04 | Low | Ram EPD -> lamb weight/grade consequence not traced |

## SH-04 - Siting brief (Medium)

- Where: housing/pasture guide read paths (no dry-run found).
- Fix: add a dry-run readout of rest days, headroom, THI and strike risk for a proposed paddock.
- Positive regression: just-grazed paddock in a heatwave warns before purchase.
- Negative regression: rested paddock in moderate weather shows no warning.
- Re-verified: `src/farmbench/engine/housing.ts:286-299` returns only the static `HOUSING_GUIDE_MATRIX` rows; no proposed-paddock dry-run exists (source-verified).

## SH-F02 - Herd abstractions (Medium)

- Where: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` reads herd `daysSinceBirth`/`head`.
- Fix: cohort-level ages when detail is enabled; invariant that cohort head sums to herd head.
- Positive regression: mixed ewe/lamb flock reports per-cohort cull classes.
- Negative regression: single-cohort flock unchanged.
- Re-verified: `src/farmbench/engine/livestock-cohorts.ts:1656-1685` reads the herd-level age/condition/health. Generic cohort records are validated at `src/farmbench/engine/state/invariants-advanced-systems.ts:332-349`, but no invariant reconciles the sum of cohort head with `herd.head` (source-verified). Improved fix: add that reconciliation to the existing cohort validator rather than a new sheep-specific module.

## SH-08 (Low, corrected) - Lifespan advisory

- Where: `SPECIES_GROWTH_CURVES.sheep.lifespanDays` vs `cullClassForHerd`.
- Fix: document as descriptive or consume it in senescence.
- Positive regression: aged ewe gets an age-related cull reason.
- Negative regression: young lame ewe still culled on health.
- Correction (source-verified): `cullClassForHerd` DOES consume the 2,190-day lifespan - `const aged = age >= 2190` at `src/farmbench/engine/livestock-cohorts.ts:1658`, folded into `lame` at `:1664` and `monthsLate` at `:1677`. The real defect is that the number is a duplicated literal rather than a read of `SPECIES_GROWTH_CURVES.sheep.lifespanDays` (`src/farmbench/engine/livestock-growth.ts:87-98`), so the two can drift. Improved fix: read the curve constant in `cullClassForHerd`.

## SH-F03 (Low, corrected) - Stale citation

- Where: prompt section 1.
- Fix: point to `registry-livestock-sales.ts#buyLivestock`.
- Correction (source-verified): `createLivestockSystem` is not stale or missing - it exists at `src/farmbench/engine/livestock.ts:368` and is registered as the daily tick system at `src/farmbench/engine/systems.ts:194`. The prompt cites it for herd instantiation, which is the wrong owner; `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) creates the herd. The fix target is right, the premise "does not exist" is not.

## [INVALIDATED] SH-F04 - EPD depth (Low)

- Where: `src/farmbench/engine/livestock-genetics.ts#selectionIndex`.
- Fix: trace first; add a test if absent.
- Positive regression: high-growth ram -> heavier lamb.
- Negative regression: default ram unchanged.
- Invalidated (source-verified): the consequence is now traced. Sire growth EPDs feed `sireEpdHerdProjection` (`src/farmbench/engine/livestock-cohorts.ts:1255-1290`) which is consumed at `src/farmbench/engine/livestock-tick.ts:1715` and `src/farmbench/engine/observe-alerts.ts:3168`; per-head `epdGrowthMultiplier` is applied at `livestock-cohorts.ts:669`; and sire birth-weight EPD adjusts newborn weight in `calveAnimals` (`:1312-1318`). `selectionIndex` is the mating-ranking helper (`livestock-genetics.ts:238-253`). No code gap remains; a test may still be desirable but the finding as a defect is closed.

## New findings (enhancement pass)

### NEW-01 - Lambing resets herd age to 0 and blocks rebreeding for 240 days (Medium)

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (`daysSinceBirth: 0` at `:334`); readiness gates `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:271-291`, `:320-371` and `src/farmbench/engine/advanced-reproduction.ts:104`.
- Why: a ewe's gestation ends by resetting the whole herd's age clock to zero. `rebreedingStatus` waits the 45-day ewe voluntary wait (`REPRODUCTION_CURVES.ewe`, `livestock-growth.ts:395-400`), but `breedingReady` then requires `minAgeDays: 240` (`BREEDING_WINDOWS.ewe`, `livestock-breeding.ts:44`). A ewe therefore cannot conceive again until 240 days after lambing, so a second lambing inside the 365-day horizon is impossible even though 45 + 147 days would fit.
- Fix: do not overwrite the dam herd's age at parturition; track newborn age on the cohort/detail seam (same fix as swine SW-F02), or let the rebreeding gate use days-since-last-parturition instead of `daysSinceBirth`.
- Positive regression: a ewe herd that lambs on day 50 is breedable again after the 45-day voluntary wait and can lamb twice in a year.
- Negative regression: a never-bred immature ewe is still refused below 240 days, and the colostrum window is unchanged.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| SH-04 | Confirmed (Medium) |
| SH-F02 | Confirmed (Medium) - generic cohort invariant exists, no head-sum rule |
| SH-08 | Corrected (Low) - lifespan is consumed as a duplicated literal |
| SH-F03 | Corrected (Low) - the cited symbol exists; wrong owner for acquisition |
| SH-F04 | Invalidated - EPD consequence traced to live tick/observation consumers |
| NEW-01 | New (Medium) |

Counts: confirmed 2, corrected 2, invalidated 1, new 1.

Fix collision check: NEW-01 and SW-F02 (swine report) propose the same dam-age/newborn-age separation on the shared `advanceHerdGestation`; they must be implemented once in that shared helper, not per species. SH-F02's cohort-head invariant is the same proposal as SW-F05's; one shared invariant satisfies both.
