# Verification — apple orchard

## Evidence identity

Seed `1`, ruleset `standard`, canonical `standard` opening (one 40-acre `F-001`, cash
`10,000,000¢`, operating line `5,000,000¢`), observability `full`, livestock detail `herd`,
perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon,
`realism_v1` where the frost-pocket / microclimate seam matters. Repeat seeds `2` and `3`
and the 730-day run are **not executed**. Runtime behavior is **not re-probed**: no test, lint,
typecheck, `lat check`, full check chain, dispatcher probe or live provider was run.

## Evidence base read

- Root `README.md`; `CHANGELOG.md` searched for perennial entries (lines 65, 77, 151, 181,
  183, 185 cited as historical claims only).
- `lat.md/` read in full for: `crops.md`, `crop-operations.md`, `tools.md`,
  `tool-plumbing.md`, `scoring.md`, `finance-night.md`, `scheduler.md`, `weather.md`,
  `invariants.md`, `state-model.md`, `design-decisions.md`, `architecture.md`,
  `simulation.md`, `persistence.md`. `tool-catalog.md` was consulted for the perennial
  registry-group entry. Other top-level docs were not needed for any apple settlement symbol.
- Source anchors per finding in `findings-and-fixes.md`; primary files:
  `src/farmbench/engine/perennial-blocks.ts`,
  `src/farmbench/tools/registry/perennial-blocks.ts`,
  `src/farmbench/catalog/schemas.ts`, `src/farmbench/engine/agronomy.ts`,
  `src/farmbench/engine/agronomy-field-weather.ts`,
  `src/farmbench/engine/finance/structure-wear-night.ts`,
  `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/postharvest.ts`,
  `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/lender.ts`.
- Committed artifacts: `docs/reference/tools/field-work-19.json` (generated tool schema),
  `src/farmbench/catalog/data/labour/labour.json`.
- Historical leads only: `gameplay_ux_reports/consequences/crops/18-apple-orchard.md`,
  `frontend_reports/17-perennial-orchard-vineyard-farmer/report.md`,
  `future_plans/similar/crops/apples.md`, `gameplay_ux_prompts/**`. The target folder had
  no prior report.

## Authorized probe evidence

None. No operator authorization for a fixed-seed public-dispatcher probe was provided, so
none was attempted. `src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized` was not
invoked. No `runtime-probed` claim appears in this folder.

## Source-derived checks

All checks are **source-verified** unless marked **committed-artifact**.

1. Profile identity: `PERENNIAL_PROFILES.apple` = label `Apple orchard`, chill 900, dormant
   350–70, thin 100–160, bearing 4, biennial 0.18, target 65, establishment 1,800,000¢/ac,
   prune 24,000¢/ac, thin 32,000¢/ac, 20,000 lb/ac at 45¢/lb
   (`src/farmbench/engine/perennial-blocks.ts` lines 114–129).
2. Catalog separation: `CROP_IDS` lists 17 annual/flower ids and not `apple`
   (`src/farmbench/catalog/schemas.ts` lines 44–62); `isCatalogCropId` is a pure membership
   test (92–94) and `findCropDefinition` returns undefined for a non-catalog id
   (`src/farmbench/catalog/crops.ts` 236–242). `plant_field` resolves the crop from the catalog
   and returns `UNKNOWN_CROP` (`src/farmbench/tools/registry-work-order-planting.ts` 717–726);
   a field carrying a block is refused earlier with `BLOCK_FIELD_OCCUPIED`
   (`src/farmbench/tools/registry/field-work.ts` line 309).
3. Block identity: `isPerennialCropId` is an `Object.hasOwn` membership test over the profile
   table (264–266); `blockStructureId(fieldId)` = `PERENNIAL-<fieldId>` (274–276).
4. Establishment: cost `Math.max(1, round(acres × 1,800,000 × trainingCostFactor))`
   (279–292); `establishBlock` refuses an occupied field, a same-year harvest/removal, and
   insufficient cash (412–438); it writes the block with `cropLoadPct = 65` and an empty
   history, posts `equipment` debit / `cash` credit, appends the structure at condition 100 and
   sets cash from the ledger (446–499).
5. Opening arithmetic: `F-001` is 40 acres and cash is 10,000,000¢
   (`src/farmbench/engine/scenario.ts` 707–728, 82); `40 × 1,800,000 = 72,000,000¢` >
   10,000,000¢. The operating line is 5,000,000¢ (line 83) and `establishBlock` never reads it
   (only `state.finance.cashCents`, line 436). No partial-acre argument exists in the tool
   schema (registry lines 148–200).
6. Prune: window check 524–526; season identity via `careSeasonStartYear` (366–374) with the
   wrap-aware `lastPruneSeasonStartYear` (377–395); once-per-season refusal 533–535; cost
   `round(acres × 24,000)` (536–539); cash check 540–542; patch + posting through
   `applyBlockWork` (545–562, 612–645). A prune clears `frostInjuryPct` and stamps the year
   (556–560).
7. Thin: load 0–100 validation 579–581; window 582–584; once-per-year 585–587; cost
   `round(acres × 32,000)` (588–594); patch `lastThinYearIndex/Day` and `cropLoadPct`
   (602–607). Nothing else writes `cropLoadPct` (establish writes 65, line 454).
8. Owner hours: `PERENNIAL_OWNER_HOURS` = establish 4, prune 2, thin 2, harvest 3, remove 2
   (`tools/registry/perennial-blocks.ts` 31–33); `perennialCapacityGate` refuses above
   `OWNER_OPERATOR_BANDS.maxHoursPerDay` (42–64); the cap is 12 from
   `labour.json` [committed-artifact]; hours reset at Night
   (`src/farmbench/engine/labor-system.ts` 400–425).
9. Bearing gate: `age = yearIndex − establishedYearIndex + 1`; `age < 4` → `NOT_BEARING`;
   establishment-day guard; `ALREADY_HARVESTED` from field guard and history
   (`perennial-blocks.ts` 977–999). In a 365-day run only year 0 exists, so apple can never
   bear; in a 730-day run only years 0–1 exist, still below age 4.
10. Factor arithmetic: age term `0.25 + age/6`; missed prune ×0.85; overload
    `1 − min(0.25, (load−65)×0.005)`; frost `1 − min(0.5, injury/100)`; disease
    `0.85 + 0.15 × (1 − disease/100)`; biennial ×0.82 when `last > mean` of the real history
    and history length ≥ 2; noise `0.97 + 0.03 × uniform`; clamp `[0.6, 1.2]`
    (1466–1515). Worked values: age 4 care = 0.917; missed prune = 0.779; plus load 100 =
    0.643; plus 100% frost = clamp 0.6.
11. Grade/value: grade thresholds 0.85 / 0.7; grade factors 1 / 0.85 / 0.65; quantity
    `round(acres × 20,000 × factor × trainingYield)`; value `round(qty × 45 × gradeFactor)`
    (1004–1080). Training factors `open_center 1/1`, `vertical_shoot 1.08/1.05`,
    `pergola 1.15/1.18`, `spur_pruned 0.96/0.92` (242–252).
12. History: real records skip duplicate year; advisory records never consume the real slot
    (660–670); the series keeps the last four (684); `boundedYieldHistory` drops skipped
    entries first but is only used by the backfill (906–925, 932–959); `MAX_BLOCK_YIELD_HISTORY`
    is 4 (261) and the invariant enforces it (`invariants-extra.ts` 530–547).
13. Winter injury: only at Night; only for provisional-hardiness ids; hardiness −2 °C for apple
    (`src/farmbench/engine/weather.ts` line 78, re-exported by `water-rights.ts` 1251–1265,
    provisional list 1280–1288); 25% per degree, clamped 1–100 (724, 747–750); suppressed when
    `lastFrostInjuryYearIndex === year` (744). The Night tick computes `frostKillMinC` for every
    field (`agronomy-field-weather.ts` 144–146) and calls the stamper (`agronomy.ts` 1370),
    merging the stamp back at 2084–2095.
14. Frost harvest gate: `frostHarvestGateForField` is block-aware (819–842) but has **no
    caller** anywhere in `src/` or `tests/` (grep). `lat.md/weather.md` line 27 says water
    operations delegates frost harvest gating to weather through it; source contradicts that
    doc. Block harvest (`harvest_perennial_block`) never calls a frost gate.
15. Disease: `recordBlockDiseasePressure` has no caller; `ROTATION_PATHOGEN_HOST_GROUPS.apple`
    is `orchard_replant` (`crop-quality.ts` 1672); `orchardReplantSuccessorPressure` returns 0
    when the recorded disease is 0 (823–846); removal writes the disease stamp into history
    (1402–1415).
16. Chill: `chillHours` is read nowhere outside the profile literals (grep across
    `src/farmbench`); `chill-photoperiod.ts` serves annual-crop vernalization, not blocks.
17. Skipped marker: `recordBlockSkippedYear` has no caller; the marker is written only by the
    private `backfillSkippedYears` inside `harvestBlock` (932–959, 1036–1053).
18. Sale: lot must be a perennial-crop lot with positive quantity; flower lot refused;
    instant-sale basis asserted (missing basis is accepted as legacy); `sample` refused;
    lien guard; safe-integer positive per-unit price; revenue is exactly `lot.valueCents`;
    posts `cash` debit / `crop_sales` credit and consumes the lot (1125–1248).
19. Disposal: `disposePerennialFruitLot` posts `losses` debit / `cash` credit of 2,500¢ and
    consumes the lot (1257–1318); reachable from `donate` (`community.ts` 1442–1451), the
    `sell_direct` forced-sale branches (`market-channels.ts` 723–782) and
    `process_value_added_batch` (`value-added-processing.ts` 121–130).
20. Removal: structure must exist (1344–1350); lien guard with `pay_off_lien` (1353–1368);
    salvage is the worn resale (1372); `fullResaleValueCents` is the NAV basis (1373–1380);
    same-year harvest charge only for an establishment-year harvest (1384–1390); history row
    and `lastPerennialRemovalYearIndex` written (1402–1415); salvage posted `cash` debit /
    `equipment` credit when positive (1417–1436).
21. Structure sale blocked while block lives: `structureInUse` returns `inUse: true` with
    `remove_perennial_block` (`src/farmbench/tools/registry/structures.ts` 59–72).
22. Structure wear: every 30th day, condition −0.5 for every structure through
    `applyStructureConditionWrite` (`finance/structure-wear-night.ts` 15–53;
    `machinery.ts` 540–552). NAV prices the full basis and subtracts the condition write-down
    (`scoring.ts` 431–458, 790–796); forced structures haircut 0.5 (1054–1080).
23. Post-harvest laundering: `postharvestProduceGrade` reads storage loss/bruise/chill only
    (`postharvest.ts` 107–126); `processHarvestLot` accepts an apple lb lot through
    `lotQuantityKg` (229–262, 500–560) and mints `-GRADED` grade `A` with a 10–22% premium
    (620–670); `sellPerennialFruitLot` never calls `gradedLotSaleGate`
    (`value-added-processing.ts` 481–512) and accepts the unstamped graded lot
    (`perennial-blocks.ts` 323–328, 1164–1181).
24. Refused-lot NAV: inventory is summed at `lot.valueCents` (`scoring.ts` 771–779); no
    Night pass writes down a lot without `storageQuality` (`crop-quality.ts` 1365–1372).
25. Horizon: `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1` (line 110) is used by the block
    view and payback alerts regardless of the configured attempt horizon
    (up to 3,650 days, `runner/results.ts` line 181).

## Replay and year-boundary assertions

- **Determinism:** every apple path is a pure function of `FarmState`, `SimClock` and seed;
  the only draw is `uniform(seed, 'agronomy.yield_noise', day, phase, 0)` with a deterministic
  phase from `rngPhaseCoordinate(year, 'night', 'perennial', fieldId)`
  (`src/farmbench/core/rng.ts` 99–123). No wall clock or mutable module state enters block state.
- **Snapshot durability:** `perennialBlock`, `structures`, `inventory`, `ledger`, `finance`,
  `programsState` and `wellbeing` are plain serialisable `FarmState` fields (state-model.md;
  persistence.md). Nothing in the apple lifecycle writes a non-canonical object.
- **Day 365/730:** no rollover writer touches `perennialBlock` (grep across
  `src/farmbench/engine`). Prune season identity wraps correctly (`careSeasonStartYear`),
  thin becomes due by year mismatch, history is never cleared, age is derived from
  `establishedYearIndex`, structure condition continues to wear, and the field harvest/removal
  guards persist.
- **Unharvested year:** no marker is persisted at the boundary; the marker appears only if a
  later harvest backfills it (finding F6). This is the one persistence gap.
- **Replay of mutations:** duplicate prune/thin/harvest/sale/removal calls are rejected by
  persisted stamps or consumed lots before any second posting (gate 9).

## Explicit non-re-probed statements

- Seeds `2` and `3` were not run; seed variation is not claimed.
- No 730-day run was executed; year-boundary claims are source-derived.
- No `realism_v1` run was executed; frost-pocket claims are read from source.
- No dispatcher probe, test, lint, typecheck, `lat check`, full check chain or live model
  provider was run.
- No UI/web-client behavior was exercised; `gameplay_ux_reports` findings are historical.
- No claim in this folder asserts that a tool call succeeds at runtime; every gate verdict is
  a source-derived verdict.
