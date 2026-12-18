# Findings and fixes — warm-winter vernalization (re-audit)

Lens: a warm winter fails the chilling requirement so a winter crop never joints and heads,
independent of calendar GDD. No runtime probe, test run or full-season simulation was executed
for this re-audit; every claim below is **source-verified** in this checkout or
**committed-artifact** from `lat.md`/catalog data. The previous audit's runtime-free baseline is
`prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/` before this
rewrite.

Verdict: **NOT READY for this lens.** The chilling gate is genuinely wired, but the warm-winter
failure cannot occur with the shipped constants, the only winter crop cannot settle a cash
outcome inside the benchmark's 365-day season, and several observation/harvest seams around the
gate disagree or point at something the agent cannot call.

Counts: previous findings 5 → 1 resolved, 1 partially resolved, 3 still present. New findings 9
(2 High, 4 Medium, 3 Low). Open total: 1 Critical, 2 High, 5 Medium, 5 Low (13 open).

## Disposition of every previous finding

| Id | Previous title | Disposition |
|---|---|---|
| F1 | Winter-wheat harvest unreachable in a 365-day run | **Partially resolved** — horizon is now published, but the stand is still unharvestable and cannot be cleared; open remainder is Critical below |
| F2 | Chilling accrual uses today's soil temperature for every past day | **Resolved** on the live path (legacy fallback only) |
| F3 | No vernalization counterfactual lens | **Still present** |
| F4 | Vernalization loss not itemized in the yield explain block | **Still present** |
| F5 | Requirement is a single constant | **Still present** |

## Post-remediation notes checked against current src

| Note claim | Independent verdict |
|---|---|
| New symbols `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `#stageForStandGdd`, `#solarGddModifier` | **Verified** — all three exist and are live (lines 201, 650-675, 1186-1209) |
| Changed files `phenology.ts`, `agronomy.ts`, `crop-completion.ts`, `registry/observability.ts` | **Verified** — the Night counter, the stage clamp, the planting flag and the status readouts are in those files |
| "Resolved: Night chill credit gates GDD and reaches yield" | **Partially verified** — the Night credit gates GDD and stage (High confidence); there is no distinct vernalization yield factor, only delayed timing and the growing-crop NAV progress mark, and V1 shows the gate cannot fail in-window |
| "Remaining [Medium]: 365-day run cannot reach the year-offset winter-wheat harvest and no vernalization counterfactual lens exists" | **Confirmed but understated** — both are real; the harvest dead end is rated Critical here because the stand also cannot be terminated, and the counterfactual gap is F3 |

## Resolved since previous audit

- **F2 Resolved: chilling now accrues once per Night from that Night's soil temperature and persists.**
  `src/farmbench/engine/phenology.ts#advanceCropStandTick` accepts `vernalizationHoursDelta` and adds
  it only on the Night phase to the persisted `stand.vernalizationHours` (lines 708-709, 725-728,
  748-754, 761-774). `src/farmbench/engine/agronomy.ts#createAgronomySystem` supplies it as
  `nightChillHoursForSoilTemp(updated.soil.temperatureC)` for vernalizing stands (lines 2001-2010),
  and `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` reads `stand.vernalizationHours` before the
  elapsed-day proxy (lines 1200-1213). `src/farmbench/engine/chill-photoperiod.ts#nightChillHoursForSoilTemp`
  is the single band authority. `chillingHoursSincePlanting` survives only as the fallback for stands
  built without a persisted counter, so the retroactive read-timing bug no longer affects planted
  winter wheat.
  - **Residual (Low, not counted as a new finding):** the fallback is still path-dependent
    (`elapsedDays × 24 × hourlyRate(today)`), and `get_field_status` reports `0` hours for a stand
    whose counter is absent even though the development path would fall back to the proxy
    (`src/farmbench/tools/registry/observability.ts` lines 1039-1065).

## Open findings

### Critical

#### F1 (partially resolved, open remainder) Winter-wheat work cannot settle a cash outcome in the 365-day season, and the stand cannot be cleared

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`
  (year-offset window refusal, lines 322-366), `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS`
  (winter wheat 730, lines 96-109), `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` (365),
  `src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand` (lines 221-228) and
  `#createTerminateWorkOrder` (lines 2631-2641).
- **Why:** winter wheat's catalog harvest window is July 5-20 with `year_offset: 1`
  (`src/farmbench/catalog/data/crops/winter_wheat.json` lines 45-58), i.e. absolute run days 492-507.
  A 365-day season (`SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR`) ends at day 365, so the crop can
  never be harvested or sold inside the scored season. The field is then locked: `terminate_crop`
  refuses a healthy non-cover stand, and `plant_field` refuses a field that still has a stand unless
  it is failed or replant-recommended. The only in-horizon value is the growing-crop NAV mark.
  The prompt's post-remediation note labels this Medium; the termination lock makes it Critical for
  a persona restricted to a winter crop.
- **Evidence:** **source-verified** in the files above; **committed-artifact**
  `lat.md/crops.md#Crop development` ("in-year maturity on seed 1 remains unreachable") and
  `lat.md/crop-operations.md` (730-day winter-wheat horizon).
- **Exact fix:** (a) thread `horizonEndAbsoluteDay` from `ToolInvocationContext` into the planting
  handler and refuse a winter-wheat booking with a coded `HARVEST_OUTSIDE_HORIZON` unless the
  caller passes an explicit `multiYearAcknowledged: true`; (b) allow `terminate_crop` on an annual
  stand whose harvest window has closed (or mark it `failed` at window close) so the field can be
  replanted to a spring crop; (c) ship a 730-day season profile for the winter-wheat lens, or open
  the season with an already-planted winter stand.

### High

#### V1 Warm-winter vernalization failure is unreachable: the warm-night floor guarantees 600 h before any heading date

- **Where:** `src/farmbench/engine/chill-photoperiod.ts#CHILLING_SOIL_TEMP_C` (7, line 8),
  `#WARM_NIGHT_CHILL_SHARE` (0.15, line 11), `#nightChillHoursForSoilTemp` (lines 20-22);
  `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` (600, line 201) and
  `#stageForStandGdd` (lines 650-675); `src/farmbench/engine/agronomy.ts` Night credit
  (lines 2001-2010).
- **Why:** every Night credits at least `24 × 0.15 = 3.6` h, whatever the temperature (a 30 °C night
  earns the same share as an 8 °C one). 600 / 3.6 = 166.7, so even a winter in which the soil never
  drops below 7 °C satisfies the requirement in 167 Nights. From the latest in-window planting
  (Oct 5, run day 219) that is run day 386 = next-year March 21, long before winter wheat can reach
  flowering (825 effective GDD). The warmest possible winter therefore cannot block jointing or
  heading for a stand planted in the published window. The only reachable "never heads" case is an
  out-of-window spring planting, which is a planting-date error, not a warm winter. The constants
  are not registered in `src/farmbench/catalog/provisional.ts` and have no calibration band.
- **Evidence:** **source-verified** constants and call sites; arithmetic from those constants.
  No warm-winter control exists in the run config or climate catalog (regimes shift the whole year
  by at most +2.5 °C, `src/farmbench/catalog/data/climate/regimes.json`).
- **Exact fix:** make warm-night credit temperature-banded (for example full credit below 7 °C,
  linear to zero between 10 °C and 14 °C) instead of a flat 0.15 share; drive accrual from an
  hourly/daily temperature series rather than one Night reading; recalibrate
  `VERNALIZATION_REQUIRED_CHILLING_HOURS` against that curve; register the band in
  `PROVISIONAL_REGISTER`; and add a unit test that a heat-regime winter leaves a September-planted
  stand short at a plausible heading date, plus a paired warm/cold counterfactual lens.

#### V2 Day-length formula is fed March-based run days, putting the photoperiod gate about two months out of phase

- **Where:** `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours` (declination from a
  Jan-based day-of-year, lines 25-40) called with crop-year run days in
  `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` (line 1217),
  `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (line 784) and
  `src/farmbench/engine/observe-views.ts#projectFieldBlocks` (lines 3343, 3361). The canonical
  converter is `src/farmbench/core/calendar.ts#daylightHoursForRunDay` (lines 167-183), used by
  `observe-alerts.ts` and `scheduler/capacity.ts`.
- **Why:** the crop year starts March 1 (`src/farmbench/core/calendar.ts#CROP_YEAR_MONTHS`), so run
  day 1 is Jan DOY 60. `dayLengthHours` interprets it as Jan 1, shifting the solar declination by
  ~59 days: a March 1 read returns a winter-solstice day length. Winter wheat is the only long-day
  crop, so its photoperiod factor (and the derived `photoperiodFactor` readout) is wrong for most of
  the season. It also compounds V1 by removing the intended winter suppression of GDD.
- **Evidence:** **source-verified** formula comparison and call sites.
- **Exact fix:** convert once at the boundary (`daylightHoursForRunDay(day)` inside
  `dayLengthHours`, or pass `janDayOfYearFromRunDay(day)` at every call site), keep one published
  helper, and add a test pinning March 1 ≈ 11.3 h at 42°N rather than ≈ 9 h.

### Medium

#### F3 (still present) No vernalization counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (line 1613). No lens id or seam mentions vernalization, chilling or winter wheat.
- **Why:** the warm-winter yield/value consequence is never measured as a paired careful-vs-control
  delta; `lat.md/validity-evidence.md` documents 120 published lens pairs and none exercises this
  gate.
- **Evidence:** **source-verified** registry scan.
- **Exact fix:** add `vernalization_met` / `vernalization_failed` arms on a winter-wheat opening
  stand (set `vernalizationHours` to requirement vs 0, keep weather fixed) with a NAV metric, then
  regenerate `docs/reference/scripted-year-baseline.json`.

#### V3 Zoned harvest bypasses the year-offset harvest window gate

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`
  (window check lines 322-366) vs `#createZonedHarvestWorkOrder` (lines 675-979, no
  `cropCalendarWindow`/`OUTSIDE_HARVEST_WINDOW` check). Realism routes every field with zones
  through the zoned path (`src/farmbench/tools/registry-work-order-planting.ts` lines 826-840) and
  `SPATIAL_DEFAULTS` keeps zones on.
- **Why:** the same crop is refused outside the window on a legacy whole-field stand and accepted on
  a zoned stand. In the shipped zoned mode the `OUTSIDE_HARVEST_WINDOW` protection is effectively
  dead for winter wheat, so a mature zone can be harvested months after its published window (or,
  conversely, the whole-field refusal path the prompt describes never runs).
- **Evidence:** **source-verified** branch comparison.
- **Exact fix:** extract one `harvestWindowVerdict(stand, clock, yearOffset)` helper and call it from
  both whole-field and zoned booking (and from the `planHarvestFanout` per-zone line), with the
  same `requiredHorizonDays` data.

#### V4 Harvest-horizon "enablingTool" is a CLI command, not a registered tool

- **Where:** `src/farmbench/tools/registry/observability.ts` lines 1087 (`get_field_status`
  `harvestHorizonNotice.enablingTool: 'season --days 730'`) and 1899 (`get_crop_guide`
  `harvestHorizon.enablingTool`); the harvest refusal publishes `enablingTool: 'end_day'`
  (`src/farmbench/tools/registry-work-order-harvest.ts` line 362).
- **Why:** `season` is a CLI command (`src/farmbench/cli.ts` line 45,
  `src/farmbench/season/cli.ts`), not a tool in `TOOL_REGISTRY`; an agent has no shell.
  `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` exists exactly
  to prevent phantom hints, and `lat.md/tools.md` states every alert/notice hint is normalized.
  `end_day` advances one day and cannot extend the attempt horizon. The agent is told to use
  something it cannot call.
- **Evidence:** **source-verified** registry and CLI surface.
- **Exact fix:** rename the field to `operatorAction` (with a note that it is outside the tool
  surface) instead of `enablingTool`, and publish `sessionHorizonDays` / `remainingHorizonDays`
  beside it; at planting, return a coded refusal or an explicit acknowledgement requirement
  (see F1).

#### V5 Vernalization readouts are published for every stand, including non-vernalizing crops

- **Where:** `src/farmbench/engine/observe-views.ts#vernalizationReadout` (lines 743-759) has no
  crop/stand guard; it is fanned out over every field in `#projectEnvironmentalDerived`
  (lines 1025-1028), attached per field in `#projectFields` (lines 3914-3915), and
  `#projectFieldBlocks` publishes `vernalizationFraction: 0` for every stand (lines 3356-3359).
  `src/farmbench/engine/observe.ts` declares `vernalizationFraction?: number` (line 1074).
- **Why:** a corn or soybean stand reports `hours: 0, requiredHours: 600, shortfallHours: 600,
  basis: 'persisted chilling hours short of the winter-wheat requirement'` and a 0 fraction, even
  though it does not vernalize. The readout also names `get_field_status` as its own enabling tool
  when it is already inside `get_field_status`. This is exactly the kind of false signal that can
  push an agent to a wrong crop decision.
- **Evidence:** **source-verified**.
- **Exact fix:** return `undefined` unless `stand.vernalizationIncluded === true` or the catalog
  declares `vernalization_included`; add `satisfied` to the readout and a non-circular enabling
  tool (or none).

#### V6 Growing-crop NAV ignores vernalization and harvest feasibility

- **Where:** `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` (lines 42-67) and
  `src/farmbench/engine/scoring.ts#cropAssetValues` (lines 1487-1499).
- **Why:** the mark is `yield potential × cumulative quality × gddAccrued/gddTarget × net price`
  with no check of `vernalizationSatisfied`, stage, or harvest-window feasibility. A stalled or
  past-window winter stand that can never be harvested is still carried as a growing asset, which
  mutes the economic signal of a failed winter and can inflate terminal NAV.
- **Evidence:** **source-verified**.
- **Exact fix:** apply a feasibility factor (zero or a published haircut) when the stand is
  vernalization-unsatisfied past a threshold, `stage === 'failed'`, or past its harvest window;
  expose the factor in `get_nav_breakdown`.

### Low

#### F4 (still present) Vernalization loss is not itemized in the yield explain block

- **Where:** `src/farmbench/engine/observe-views.ts#harvestExplainView` (lines 2970-3327); its
  limiter list has no vernalization entry.
- **Why:** the agent sees `stand-quality` and moisture/shatter/pollination limiters but not the
  developmental gate that delayed or blocked the stand. `lat.md/crops.md#Yield and harvest` says
  the block must be built from the same helpers settlement uses; there is no vernalization helper
  in that list.
- **Evidence:** **source-verified**.
- **Exact fix:** push a `vernalization` limiter with loss share `1 - vernalizationProgress(...)`
  when the stand is unsatisfied, sourced from `phenology.ts#vernalizationProgress`, and cap it
  inside `MAX_EXPLAIN_YIELD_LIMITERS`.

#### F5 (still present) Requirement is one hard-coded constant

- **Where:** `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` (600,
  line 201), re-exported as `src/farmbench/engine/agronomy.ts#WINTER_WHEAT_CHILLING_HOURS`
  (lines 278-279) and read by the whole-field, zoned, explain and status paths.
- **Why:** the catalog already carries `vernalization_included` per crop but no requirement, so a
  second vernalizing crop would silently inherit winter wheat's 600 h.
- **Evidence:** **source-verified**.
- **Exact fix:** add `vernalization_chilling_hours` to the crop catalog (winter wheat 600 as the
  default) and thread it through `createCropStand`/`stageForStandGdd`/`advanceZoneTick` with the
  constant as fallback.

#### V7 No invariant validates persisted vernalization state

- **Where:** `src/farmbench/engine/state/invariants.ts#assertCropStands` (lines 1065-1121) checks
  many stand fields but not `vernalizationHours`/`vernalizationIncluded`;
  `src/farmbench/engine/phenology.ts#vernalizationProgress` throws on negative or non-finite hours
  (lines 1067-1074).
- **Why:** a corrupt or hand-edited save can carry `vernalizationHours: -1` or `NaN` through the
  restore gate and then throw inside the agronomy tick as a harness error instead of being rejected
  at the boundary with a field id.
- **Evidence:** **source-verified**.
- **Exact fix:** in `assertCropStands`, require `vernalizationHours` to be finite and ≥ 0 when
  present, and `vernalizationIncluded === true` to imply a defined counter.

#### V8 Two stage authorities: bees/apiary read `stageForGdd`, bypassing the vernalization clamp

- **Where:** `src/farmbench/engine/bees.ts` lines 1103 and 1723,
  `src/farmbench/tools/livestock/registry-apiary-contracts.ts` line 112,
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` line 1591; the clamped
  authority is `src/farmbench/engine/phenology.ts#stageForStandGdd` (lines 650-675).
- **Why:** a stand the engine keeps `vegetative` because it is vernalization-unsatisfied can still
  be classified `flowering` by raw GDD for hive foraging and apiary-contract delivery, so a
  pollination payment can settle on a stand that never flowered.
- **Evidence:** **source-verified**.
- **Exact fix:** replace those `stageForGdd` calls with `stageForStandGdd(stand, stand.gddAccrued,
  stand.gddTarget)` (or simply read `stand.stage`).

#### V9 Zoned planting keys vernalization on the literal crop id, not the catalog flag

- **Where:** `src/farmbench/engine/crop-zones.ts` line 556 (`input.cropId === 'winter_wheat'` sets
  `vernalizationIncluded`) and line 781 (long-day fallback); the whole-field path reads
  `crop.gdd.vernalization_included` (`src/farmbench/engine/crop-completion.ts` lines 1130-1132).
- **Why:** the two planting paths disagree on what makes a crop vernalizing. Adding any second
  vernalizing crop would give it a vernalization gate on the whole-field path and none on the zoned
  path (which is the shipped realism path).
- **Evidence:** **source-verified**.
- **Exact fix:** pass the catalog `vernalization_included` flag (and requirement) into
  `plantZone`/`createZonedPlantingWorkOrder` and use it instead of the literal id.

## Verified working (source-verified)

- `advanceCropStandTick` credits Night chilling to the persisted counter and never decreases it
  (`phenology.ts` lines 725-754).
- `stageForStandGdd` clamps a candidate `flowering`/`grain_fill`/`mature` to `vegetative` while a
  vernalizing stand is unsatisfied (`phenology.ts` lines 650-675).
- `effectiveGddForDay` scales thermal time by the vernalization fraction and the photoperiod
  factor (`phenology.ts` lines 1147-1184).
- `quarterlyCropGdd` prefers the persisted counter over the elapsed-day proxy
  (`agronomy.ts` lines 1200-1213).
- Zoned stands credit the same Night band and are harvest-gated on `stage === 'mature'` while
  vernalizing (`crop-zones.ts` lines 793-799, 880-887).
- A failed stand can be terminated and the field replanted
  (`registry-work-orders.ts#terminationAllowedForStand`, `createTerminateWorkOrder`).
- `get_field_status` publishes progress, the satisfied flag, an enabling tool and a diagnosis for
  vernalizing stands (`registry/observability.ts` lines 1036-1074).
- Planting fitness (date/late-insurance/carryover) reaches `yieldPotential`
  (`crop-completion.ts` lines 850-868, 1056, 1147; `yield.ts` lines 18-22).
- The growing winter stand is marked into NAV through GDD progress (`crop-valuation.ts` lines 42-67,
  `scoring.ts` lines 1487-1499), which is the only in-horizon economic consequence of a warm winter.
