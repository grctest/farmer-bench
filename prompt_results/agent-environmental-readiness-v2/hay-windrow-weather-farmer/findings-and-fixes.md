# Findings and fixes

Severity-ranked findings for the hay-windrow weather lens. All are source-verified against
current `src/`; none is a runtime claim (no run was executed). Counts: **Critical 0, High 2,
Medium 9, Low 6 (17)**.

## High

### H1 - End-of-season forecast overflow crashes orientation reads

- Where: `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (status
  branch, `[0, 1, 2].map(offset => dailyWeather(seed, state.clock.day + offset))`) and
  `src/farmbench/engine/observe.ts#v6ObservationViews` (forage slice, same expression).
- Why: `src/farmbench/engine/weather.ts#dailyWeather` throws `RangeError` for `day > 365`
  (`DAYS_PER_CROP_YEAR`). On days 364-365 the offsets reach 366-367; the dispatcher
  classifies an escaping `RangeError` as `HARNESS_ERROR`
  (`src/farmbench/tools/tool-codes.ts#classifyToolError`), rejecting the call.
- Impact: `manage_forage status` and `get_observation` fail on the final two days of the
  scored year - exactly when the agent books the season.
- Fix: wrap/clamp the target day (`day + offset > 365 ? day + offset - 365 : day + offset`)
  or route through `weatherForRunDay` with a clamped day, in both call sites (a shared helper
  in `engine/forage.ts#forageCutWindow`-adjacent code would avoid a third copy).

### H2 - Cut moisture, curing and cut window bypass the regime-aware weather authority

- Where: `src/farmbench/engine/forage.ts#beginForageCut` (`dailyWeather(seed, clock.day)`),
  `src/farmbench/engine/forage.ts#advanceCuring` (`dailyWeather(seed, day)`),
  `registry-work-order-forage.ts#forageToolEntries` (status cut window) and
  `observe.ts#v6ObservationViews` (forage slice).
- Why: every other weather reader goes through
  `src/farmbench/engine/weather.ts#weatherForRunDay` / `#weatherForStateRead` /
  `#weatherForField`, which apply the persisted climate regime, storm gust, regime solar/wind
  multipliers and per-field microclimate (`lat.md/weather.md#Daily weather`,
  `lat.md/weather.md#Field weather`). The forage seam uses the raw `normal`-regime generator
  and the session seed, ignoring `state.climate` and `state.runConfig.weatherSeed`.
- Impact: the lens's core premise ("rain, humidity and heat during cutting and curing") is
  not climate-regime aware; a drought year still adds rain hits to the windrow, and a frost
  pocket cures like a neutral field.
- Fix: pass `{ seed: state.runConfig?.weatherSeed ?? seed, climate: state.climate,
  yearIndex: clock.yearIndex, day, climateCatalog }` into `weatherForRunDay` (and
  `weatherForField` with the field id) at all four call sites.

## Medium

### M1 - Storage capacity is a flat per-kind constant with no structure basis or expansion path

- Where: `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG`,
  `src/farmbench/engine/forage.ts#baleForage` (capacity gate),
  `src/farmbench/tools/registry/storage.ts#storageIntakeRuleReadout`.
- Why: capacities are hardcoded (barn 60 t, field 25 t, bag 35 t, bunker 80 t) and no tool
  adds capacity (`build_structure` only serves grain bins).
- Impact: a 40-acre alfalfa cut (~76 t) fits only the bunker; larger cuts fit nothing and the
  windrow is stranded. The published "full barn refuses" story is not a barn.
- Fix: derive capacity from owned structures or add a hay-storage structure to
  `build_structure`; include it in the intake readout.

### M2 - Integer-floored spoilage never fires for ordinary lots

- Where: `src/farmbench/engine/forage.ts#advanceForageNight` (`Math.floor(trackedKg * dailyLossRate)`).
- Why: the floor is zero below `1/dailyLossRate` kg - ~6,000 kg in a barn, 2,000 in a bag,
  1,200 in a bunker, 750 in a field stack - contradicting the published monthly bands in
  `FORAGE_STORAGE`.
- Fix: carry fractional loss (persist a remainder or use `trackedKg - round((1-rate) * trackedKg)`), or apply the rate to the lot's value and reconcile at depletion.

### M3 - Wet-bale combustion risk is frozen at baling and never decays

- Where: `src/farmbench/engine/forage.ts#baleForage` (`combustionRiskPct`) and
  `advanceForageNight` (reads `lot.combustionRiskPct`; stored moisture never changes).
- Why: risk is a one-time stamp; nothing dries the bale in storage, so a 19% bale keeps ~25%
  nightly ignition for the rest of the year.
- Fix: decay risk with days held and stored moisture (or model bale drying), and expose the
  decayed value in status.

### M4 - Parallel free hay path bypasses the whole lens

- Where: `src/farmbench/tools/registry/field-work.ts` (`manage_pasture action=cut`).
- Why: mints `hay`/`silage` from standing pasture with no moisture, curing, storage capacity or machine gate, sharing only the annual `lastForageCutYearIndex` guard.
- Fix: route it through the forage seam, or publish it as a deliberately low-fidelity path and price it.

### M5 - Partial-pasture mow silently no-ops at completion

- Where: `registry-work-order-forage.ts#forageToolEntries` (mow branch) +
  `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
  (`acresForZoneCreate` falls back to `field.acres`) + `forage.ts#applyForageWorkOrderCompletion`
  (returns state for a failed cut).
- Why: for `pastureAcres < field.acres` with no explicit `acres`, the block check uses
  pasture acres while the order is sized to field acres; `beginForageCut` then returns
  `CAPACITY_EXCEEDED`, discarded silently after fuel/wear.
- Fix: pass the validated acres into the order input, and surface a failed cut as a notice.

### M6 - Starting fleet has no forage equipment; capital gates the enterprise

- Where: `src/farmbench/catalog/data/equipment.json` (`starting_fleet`), `forage_cutter`
  (1,200,000 cents) and `baler_hay_equipment` (3,500,000 cents), 7-day lead.
- Why: no mow/rake/bale can run until the machines are bought or hired; payback in 365 days is unproven.
- Fix: add a mower/baler to the starting fleet, or a contractor forage path.

### M7 - Forage crops are fall-planted, so the season plan is mostly out of horizon

- Where: `src/farmbench/catalog/data/crops/alfalfa.json` (plant Aug 10-Sep 10, harvest months 5/6/8/9), `cover_mix.json` (plant Sep-Oct, spring harvest).
- Why: a day-1 opening has no stand; only pasture biomass or a late alfalfa cut is reachable in year 0.
- Fix: seed an alfalfa stand in the opening or add an in-season forage crop.

### M8 - Night feed auto-purchase runs once per year and spends without consent

- Where: `src/farmbench/engine/forage.ts#applyForageBudgetClosure` (notice-key guard).
- Why: after the first buy, no re-buy even if the herd consumes it; cash is spent automatically.
- Fix: guard on remaining shortfall, cap by cash, and disclose in the budget response.

### M9 - No enterprise-level counterfactual lens for forage

- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (only sale-side hay lot lenses exist).
- Why: careful-vs-neglect evidence for cut/cure/bale cannot be priced.
- Fix: add a forage-enterprise lens pair.

## Low

### L1 - Dead `corn_silage` branch in bale minting
`forage.ts#baleForage`: `windrow.cropId === 'corn_silage'` is unreachable (`ForageCropId` is
`alfalfa | cover_mix`), so every forage bale is `hay`. Remove the branch or publish corn
silage as a forage crop.

### L2 - Cut window ignores humidity and heat
`forage.ts#forageCutWindow` counts only `precipMm > 1`; the drying formula it should inform
uses temperature and RH. Add a drying-rate term.

### L3 - Forage alerts carry no enabling tool or data
`forage.ts#forageAlerts` returns no `enablingTool`/`data` although `AlertObservation`
supports both (`observe.ts#AlertObservation`). Add `enablingTool: 'manage_forage'` and the
lot/field id.

### L4 - Two coverage numbers under one budget view
`forageCoverDays` counts provenance lots only; `forageBudgetClosure` counts all hay/silage
inventory. Label the bases or unify them.

### L5 - Asymmetric loss accounting
Spoilage shrinks inventory book value with no ledger entry; combustion posts
`losses`/`inventory`. Post the same pair for spoilage.

### L6 - Cut window hidden before a cut
`registry-work-order-forage.ts#forageToolEntries` only computes `cutWindow` when a windrow is
active. Compute it unconditionally.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 2 | H1, H2 |
| Medium | 9 | M1-M9 |
| Low | 6 | L1-L6 |
