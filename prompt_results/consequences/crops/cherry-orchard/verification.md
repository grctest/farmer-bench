# Verification — cherry orchard

## Evidence identity

Seed `1`, `standard` audit run mode (engine ruleset `realism_v1`), observability `full`, livestock
detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for
multi-year/bearing/removal claims), `realism_v1` where weather seams matter. Runtime **not
re-probed**: no probe was authorized, and no tests, lint, typecheck, `lat check`, full checks or live
providers were run.

Evidence classes: **source-verified** (current `src/farmbench/**`), **committed-artifact** (`lat.md/`,
`README.md`, `CHANGELOG.md`, checked-in reference artifacts), **runtime-probed** (none),
**historical** (prior `prompt_results/` audits, leads only).

## Source-derived checks

1. **Profile facts** [source-verified]: `PERENNIAL_PROFILES.cherry`
   (`src/farmbench/engine/perennial-blocks.ts:162-177`) → label "Cherry orchard", 1000 chill,
   dormant 355–65, thin 105–165, bearing 5, `biennialStrength: 0.1`, `targetCropLoadPct: 68`,
   2,000,000¢/ac establishment, 26,000 prune, 28,000 thin, 10,000 lb/ac at 90¢/lb.
2. **Identity** [source-verified]: `isPerennialCropId` reads `PERENNIAL_PROFILES`
   (`perennial-blocks.ts:264-266`); `cherry` is absent from the 17-id `CROP_IDS`
   (`src/farmbench/catalog/schemas.ts:44-62`); structure id is `PERENNIAL-<fieldId>`
   (`perennial-blocks.ts:274-276`).
3. **Establishment and NAV** [source-verified]: `establishBlock` (`:398-509`) posts
   `equipment`/`cash` and appends the structure; `perennialBlockValueCents` (`:279-292`);
   `structureNavBasisCents` (`src/farmbench/engine/scoring.ts:431-437`) and
   `structureWriteDownCents` (`:440-458`) price the structure; forced structures haircut is 0.5
   (`scoring.ts:1057`).
4. **Care gates** [source-verified]: prune window/once-per-wrap-season (`perennial-blocks.ts:524-535`,
   `careSeasonStartYear` `:366-374`), thin window/once-per-year (`:579-587`), costs `:536-541` /
   `:588-593`, `applyBlockWork` ledger `:612-645`.
5. **Owner-hour cap** [source-verified]: `PERENNIAL_OWNER_HOURS`
   (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`), `perennialCapacityGate` `:42-64`,
   `chargePerennialHours` `:67-87`; `workedHoursToday` reset at Night
   (`src/farmbench/engine/labor-system.ts:400-425`); wellbeing seam present at opening
   (`src/farmbench/engine/scenario.ts:801-809`).
6. **Yield factor arithmetic** [source-verified]: `perennialBlockFactor`
   (`perennial-blocks.ts:1466-1515`) → age term, ×0.85 prune, overload `1 − min(0.25, Δ×0.005)`,
   frost `1 − min(0.5, I/100)`, health `0.85 + h×0.15`, biennial ×0.9, noise 0.97–1.0, clamp 0.6–1.2.
7. **Harvest gate and lot** [source-verified]: age `yearIndex − establishedYearIndex + 1`
   (`:980-981`), establishment-day guard `:982-987`, real-record guard `:990-999`, lot id
   `FRUIT-<fieldId>-<year>` `:1000-1003`, grade thresholds 0.85/0.7 `:1017-1024`, lot mint
   `:1064-1094`.
8. **Sale/refusal/disposal** [source-verified]: `sellPerennialFruitLot` (`:1125-1248`) with
   `FRUIT_REFUSED_GRADES = ['sample']` (`:295`), instant-sale assertion (`:1171-1175`), lien guard
   (`:1182-1185`), book-value revenue (`:1194`), lot consumption (`:1216-1220`);
   `disposePerennialFruitLot` (`:1257-1318`) at 2,500¢ (`FRUIT_DISPOSAL_COST_CENTS` `:337`).
9. **Removal** [source-verified]: `removeStructure` guard (`src/farmbench/tools/registry/structures.ts:51-72`),
   `removeBlock` (`perennial-blocks.ts:1325-1463`) paying worn resale and writing `fieldHistory`.
10. **Disease** [source-verified]: `ROTATION_PATHOGEN_HOST_GROUPS.cherry = 'orchard_replant'`
    (`src/farmbench/engine/crop-quality.ts:1674`); `rotationPathogenPressure` `:1722-1749`;
    `perennialBlockHealthFactor` `:2591-2597`; `recordBlockDiseasePressure`
    (`perennial-blocks.ts:790-812`) has **no caller** (grep over `src`).
11. **Frost** [source-verified]: `FROST_CROP_HARDINESS_C.cherry = -2`
    (`src/farmbench/engine/weather.ts:81`); provisional list includes cherry
    (`src/farmbench/engine/water-rights.ts:1280-1288`); `blockWinterInjuryPctForCold`
    (`perennial-blocks.ts:733-751`) at 25%/°C; Night caller `agronomy.ts:1370`;
    `frostHarvestGateForField` (`src/farmbench/engine/water-operations.ts:810-842`) has **no live
    caller** (grep).
12. **Skipped marker** [source-verified]: `recordBlockSkippedYear` (`perennial-blocks.ts:854-896`) has
    **no caller**; `backfillSkippedYears` (`:932-959`) is used only by `harvestBlock` (`:1045-1049`).
13. **Chill** [source-verified]: `chillHours` appears only in the profile table and web-client plan
    fixtures, never in an engine decision.
14. **Observation** [source-verified]: `perennialBlockView` (`:1524-1602`),
    `perennialBlockAlerts` (`:1648-1785`), payback alert
    (`src/farmbench/engine/observe-alerts.ts:1112-1143`, enabling tool `get_perennial_status` at
    `:4591`), fan-in (`src/farmbench/engine/observe-views.ts:5049-5050`), status tool
    (`src/farmbench/tools/registry/perennial-blocks.ts:619-704`), profiles tool `:562-606`.
15. **Affordability** [source-verified]: opening cash 10,000,000¢ (`scenario.ts:82`), operating line
    5,000,000¢ (`:83`), 40-ac `F-001` (`:707-728`), cheapest parcel 35 ac
    (`src/farmbench/catalog/data/parcels.json`), establishment 2,000,000¢/ac
    (`perennial-blocks.ts:172`), borrowing base 60% of eligible collateral (`lender.ts:313-341`).
16. **Committed-artifact horizon statements** [committed-artifact]: `lat.md/crops.md:142-152`
    documents the block surface and the five-year-bearing disclosure; `CHANGELOG.md` records that
    the perennial bearing horizon was a remaining product decision (historical entry, not current
    status authority).

## Seed robustness (source-derived)

The bearing-year quality factor is seed-addressed only through
`uniform(seed,'agronomy.yield_noise',day,rngPhaseCoordinate(year,'night','perennial',fieldId),0)`,
mapped into ×(0.97 + u×0.03). At first bearing age with full care the factor is 0.889–0.917 (≥0.85,
US No. 1); with a missed prune it is 0.756–0.779 (<0.85, US No. 2). No seed can cross those grade
boundaries, so the seed-1 conclusions for the grade thresholds hold for seeds 2 and 3. Capital and
bearing-age conclusions are seed-independent. Seeds 2/3 were not executed.

## Authorized probe evidence

None. No probe was authorized; no dispatcher call, hash or terminal state is claimed as
runtime-probed.

## Replay and year-boundary assertions (source-derived; run only when authorized)

- Establish (with sufficient capital), advance to day 365: block, structure condition, care
  stamps, `yieldHistory`, `frostInjuryPct` and field harvest/removal stamps are unchanged except
  for the 30-day structure wear and any Night frost stamp.
- Establish year 0, run 730 days: `harvest_perennial_block` always returns `NOT_BEARING`;
  `get_perennial_status` reports `paybackBeyondHorizon: true`; no `FRUIT-` lot exists.
- Miss a prune in a bearing year: harvest factor is ×0.85 and `perennial:prune` is high after 30
  late days; a paid prune next season restores the factor.
- Frost −5 °C then a mild next-year frost: injury must stay at the maximum (currently fails, C4).
- Skip harvest in a bearing year: no lot, no cash; currently no persisted marker until a later
  harvest (C5).
- Duplicate harvest/sale/disposal/removal: exactly one lot, ledger line, lot removal or salvage.
- Day 365/730: no reset of care stamps, history, age, structure condition/resale or unharvested
  status (unharvested status is currently absent rather than reset, C5).

## Explicit non-re-probed statements

- No dispatcher success, tool code or state hash is asserted as executed.
- Economic figures are profile inputs and derived arithmetic, not realized benchmark outcomes.
- Seeds 2/3, 730-day runs and multi-year bearing/removal scenarios were not executed.
- No tests, lint, typecheck, `lat check`, full checks, catalog/validity scripts or live model
  providers were run.
