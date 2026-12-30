# Findings and fixes — corn

Re-derived on 2026-12-29 from the current tree for
`prompts/consequences/crops/01-corn.md`. Method: static source verification.
Evidence class `source-verified` (catalog values `committed-artifact`) — runtime
behaviour was not re-probed. Run identity: seed `1`, ruleset `standard`, opening
scenario canonical, observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for
year-boundary claims).

Severity counts: **Critical 0 · High 3 · Medium 3 · Low 1.**

## Resolved since prior audit

The prior prompt_results contents in this folder were the **2026-12-28** audit
(F1–F7 below). Source is unchanged since that audit (`git` HEAD `412ab859d`,
2026-12-28 01:19 UTC; no subsequent edits to the audited files). Each prior
finding was re-checked against the current symbols and is **still open**:

| Prior finding | Status (2026-12-29) | Implementing symbol re-verified absent/resolved |
|---|---|---|
| F1 (High) — no unharvested-corn carryover marker | **Still open** | `field-history.ts#UNHARVESTED_HISTORY_MARKERS` still contains only `pumpkin`/`dry_bean`; `withUnharvestedCarryoverMarker` early-returns for `corn`; `observe-alerts.ts` ~1410 still maps markers only for pumpkin/dry_bean; `crop-zones.ts#plantZone` never reads `unharvestedCarryoverFitnessFactor`. |
| F2 (High) — zoned planting path skips calibrated curve / final-planting void | **Still open** | `crop-zones.ts#plantZone` (line ~517) still calls `plantingDateYieldFactor` and never `calibratedPlantingYieldFactor`/`finalPlantingCoverage`; whole-field `crop-completion.ts` (~853–863) does both. |
| F3 (High) — NAV marks standing corn without `shatterPct` | **Still open** | `crop-valuation.ts#growingCropValueCents` still computes `biologicalYieldPerAcre * acres * netPrice` with no `shatterPct` term; `scoring.ts#cropAssetValues` and `zone-observability.ts` both route through it. |
| F4 (Medium) — no corn catalog harvest-window gate/alert | **Still open** | `harvest-gates.ts#harvestWindowBlock` still gates only `dry_bean`, `sugar_beet`, and `year_offset >= 1`; `observe-alerts.ts` has no corn harvest-window alert. |
| F5 (Medium) — planting-window deadlines missing from observation/`get_field_status` | **Still open** | `plantingWindowDeadlines`/`deadlineObservation` still have a single caller (`registry/finance.ts` `get_upcoming_obligations`); `observe.ts#buildObservation` does not merge them. |
| F6 (Medium) — harvest history dated by harvest year, not planting year | **Still open** | `crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` calls at ~507/~531 still pass `completedClock.yearIndex`. |
| F7 (Low) — corn has no zero-payable refusal row | **Still open** | `crop-quality.ts#cropQualityRefusal` still has only `dry_bean`/`barley` branches; corn mycotoxin degrades to `sample` (0.15 discount), not refusal. |

Historical leads from other folders were checked only as leads:

| Historical lead (source) | Current status |
|---|---|
| `plans/04-agronomy.md` mentioned corn/unharvested legacy (historical plan prose) | **Not current proof.** Current source still lacks an `unharvested_corn` marker; carried as F1. |
| `prompt_results/consequences/crops/corn-early/` and sibling crop reports | Historical leads only; no corn finding was copied. `corn_early` aliases were re-verified in current source. |
| `CHANGELOG.md` "legume-N credits keep the soil pool identity", "harvest grade resolves worst-of", "harvest frost gates ignore caller forecasts" | **Verified current** in the corn path (`legumeNCreditForCrop`, `worstGrade`, `plantingFrostAssessment` seeded forecast). No fix needed. |

---

## F1 (High) — Unharvested corn leaves no persisted carryover marker, no rollover alert, and no next-season fitness penalty

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`
  (only `pumpkin` and `dry_bean`), `#unharvestedHistoryMarkerForCrop`,
  `#withUnharvestedCarryoverMarker`, `#unharvestedHistoryMarkers`,
  `#unharvestedCarryoverFitnessFactor`;
  `src/farmbench/engine/scheduler/carry-over.ts#writeCarryOverFieldMarker`,
  `#carryOverFieldMarkers`;
  `src/farmbench/engine/crop-completion.ts` (plant settlement calling
  `writeCarryOverFieldMarker`, and the day-365 Night call); `src/farmbench/engine/agronomy.ts`
  (year-365 write site); `src/farmbench/engine/observe-alerts.ts` lines ~1410–1418
  (only `unharvested_pumpkin`/`unharvested_dry_bean`); `src/farmbench/engine/crop-zones.ts#plantZone`
  (does not apply `unharvestedCarryoverFitnessFactor`).
- **Caller chain (source-verified):** `plant_field` → `createPlantingWorkOrder`
  → `createOperationWorkOrder` → scheduler completion →
  `applyCropWorkOrderCompletion` → `applyPlantCompletion` →
  `writeCarryOverFieldMarker(field, 'corn', year)` → `withUnharvestedCarryoverMarker`
  → **early return** because `unharvestedHistoryMarkerForCrop('corn')` is
  `undefined`. The agronomy day-365 branch (`input.day === 365 &&
  input.phase === 'night'`) calls the same writer and is also a no-op. Later
  `terminate_crop` removes `cropStand` with no history row. On the next planting,
  `unharvestedCarryoverFitnessFactor(history,'corn',year)` returns exactly `1`
  because `UNHARVESTED_HISTORY_MARKERS` has no corn key.
- **Persisted before/after:** before, `field.cropStand = {cropId:'corn', ...}`.
  After planting, no `field.fieldHistory` row for `corn` is written (the marker
  path is a no-op), and after day 365 the rollover row is still absent. After
  `terminate_crop` the stand is gone and there is still no row. Contrast with
  pumpkin/dry_bean, where the planting/rollover writer creates a no-yield row
  that `hasUnharvestedHistoryMarker` reads and `unharvestedCarryoverFitnessFactor`
  prices at `UNHARVESTED_CARRYOVER_PENALTY_PER_MARKER = 0.06` (floor 0.82).
- **Ledger/NAV effect:** no direct posting, but the next crop gets no 6%
  unharvested-carryover fitness haircut and no field-history rotation record;
  `field.fieldHistory` no longer shows the corn season, so the next corn misses
  the continuous-corn/host-group consequence until a later harvest row appears.
  This turns an omitted harvest into a "vanishing" year for rotation purposes.
- **Evidence class:** source-verified.
- **Severity:** High — the prompt's N2 requires an unharvested stand to leave a
  persisted, observable horizon marker; the current path leaves none at all.
- **Exact fix:**
  1. In `field-history.ts`, publish markers for both corn ids, e.g.
     `corn: 'unharvested_corn', corn_early: 'unharvested_corn_early'` in
     `UNHARVESTED_HISTORY_MARKERS` (with a bounded host-group entry already
     `corn_row_crop` in `ROTATION_PATHOGEN_HOST_GROUPS`).
  2. In `observe-alerts.ts` (~1410–1418), stop hard-coding the two-crop
     conditional; iterate `unharvestedHistoryMarkers(...)` and map marker→crop id
     through a small exported table (or use the `(cropId, yearIndex)` key), emit
     `field:unharvested:<fieldId>:<cropId>` for corn and `corn_early` and set
     severity high for corn (the prompt expects a persistent marker).
  3. In `crop-zones.ts#plantZone` / `crop-zone-commit.ts` (the default zoned
     path), multiply `plantingFitness` by
     `unharvestedCarryoverFitnessFactor(input.priorHistory, input.cropId,
     input.yearIndex)` — the zone path currently never reads it.
  4. In `crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` (F6) and
     `withHarvestHistory` key the row by the stand's planting year so a
     late-harvested stand does not lose the prior-year marker; keep the existing
     `terminate_crop` path but write the no-yield marker before removal.
- **Positive regression:**
  - Plant `F-001` to `corn` on day 110, never harvest; call `terminate_crop` on
    day 180 year 0; `get_field_status` / `carryOverFieldMarkers` returns
    `unharvested: ['unharvested_corn']`.
  - Plant `corn` again in year 1: `plantingFitness` is multiplied by `0.94`
    (one marker) and the field-history row exists; observation includes
    `field:unharvested:F-001:corn`.
- **Negative regression:**
  - An ordinary harvested corn field (`yieldPerAcre` present) produces no
    `unharvested_corn` marker; `unharvestedCarryoverFitnessFactor` returns `1`.
  - A fresh field with no history returns `1` (legacy hash unchanged).
  - A `soybean` successor is unaffected (soybean is outside the corn host group),
    proving the marker is host-scoped rather than a global yield penalty.

---

## F2 (High) — The default zoned planting path ignores the calibrated corn planting curve and the final-planting coverage void

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone` (lines 503–545:
  `plantingFitness = plantingDateYieldFactor(...)` and `createCropStand(...)`),
  `src/farmbench/engine/crop-zone-commit.ts` (zone plant commit, no
  `finalPlantingCoverage` use), `src/farmbench/tools/registry-work-order-planting.ts`
  (`createZonedPlantingWorkOrder` lines ~1880–1910 rejects a supplied
  `finalPlantingOverride` with "coverage is derived from published state" but
  never derives it), `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`
  (whole-field path applies `calibratedPlantingYieldFactor` and
  `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR`), and
  `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.corn`
  (optimal 110–125, late tiers 131–140/141+) vs `PLANTING_SLOPES.corn`
  (optimal 121, late 0.009/day) vs the catalog optimum (Apr 25–May 20 = 115–140).
- **Caller chain:** `plant_field` on the canonical opening field `F-001` (two
  zones) → `createZonedPlantingWorkOrder` → `effectData` → zone completion →
  `plantZone` → `plantingDateYieldFactor('corn', janDayOfYearFromRunDay(day))`.
  The whole-field `applyPlantCompletion` path is only reached on an unzoned
  field; the single realism mode sets `SPATIAL_DEFAULTS.zonesEnabled = true` and
  `buildOpeningStripZonesForField` attaches two zones to every opening field.
- **Persisted before/after:** before, a `plant_crop` order. After, the zone
  stand carries `plantingFitness` from the legacy slope. For day 140 (May 20,
  the catalog optimum end) the zoned path persists 0.829 whereas the whole-field
  calibrated path persists 0.95. For day 156 (Jun 5), the zoned path persists
  0.685 and never applies the 0.7 final-planting void (it would be 0.497 =
  0.71 × 0.7 on the whole-field path). The `plant_field` response advertises
  `plantingWindow` from the catalog (115–140) so the agent is told a different
  optimum than the one that actually settles in the default scenario.
- **Ledger/NAV effect:** yield potential is wrong in the default path: early
  optimum planting (day 115) is penalised 2.4% on zones although the catalog
  says optimum; late planting loses the 0.7 coverage void entirely. This is a
  persistent yield/NAV difference, not a notice.
- **Evidence class:** source-verified (arithmetic computed from the tables).
- **Severity:** High — the prompt explicitly requires out-of-window planting to
  leave a consequential state, and the live default path bypasses the published
  calibrated/final-date consequence.
- **Exact fix:**
  1. In `plantZone`, resolve `const calibrated = calibratedPlantingCropForCrop(input.cropId)`
     and compute `plantingFitness` with `calibratedPlantingYieldFactor(calibrated, janDayOfYearFromRunDay(input.day))`
     when non-null; keep `plantingDateYieldFactor` only as the no-calibration
     fallback.
  2. In the zoned completion path, compute `finalPlantingCoverage(cropId,
     plantingJanDay, finalOverride)`; multiply `plantingFitness` by
     `FINAL_PLANTING_VOID_FACTOR` when `'void_uninsured'`. Remove the blanket
     rejection of `finalPlantingOverride`, or keep the rejection only after the
     state-derived coverage is applied so the response's advice is true.
  3. Align the three tables: make `CALIBRATED_PLANTING_WINDOWS.corn.optimalEndDay`
     match the catalog optimum end (140) or derive `optimalStart/End` from the
     catalog, so `plant_field`'s `plantingWindow` and settlement agree; document
     the late tier start (131) against the catalog optimum rather than letting
     `lateTiers[0].startRunDay < optimalEndRunDay`.
- **Positive regression:**
  - On `F-001` (zones present), plant on day 156: the persisted zone
    `plantingFitness` is `0.71 × 0.7 = 0.497` (calibrated path), not 0.685.
  - Plant on day 140: `plantingFitness` 0.95, matching the whole-field path.
  - Plant on day 115 (catalog optimum start): `plantingFitness` 1.0, not 0.976.
- **Negative regression:**
  - A field with no zones still uses `applyPlantCompletion` and produces the
    same values; `finalPlantingOverride` is still rejected (or honoured
    consistently) for both paths.
  - An in-window day 120 planting is unchanged (both curves = 1.0).

---

## F3 (High) — NAV and forced-liquidation value a mature unharvested corn stand at full biological yield, ignoring persisted `shatterPct`

- **Where:** `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`
  (lines 42–60 uses `biologicalYieldPerAcre × acres × (referencePrice −
  harvestCost)` and never reads `stand.shatterPct`); `src/farmbench/engine/scoring.ts#cropAssetValues`
  (lines 1580–1615) and `#FORCED_LIQUIDATION_HAIRCUTS.growing = 0.85`;
  `src/farmbench/engine/phenology.ts#advanceCropStandTick` (lines 859–868
  persist `shatterPct = max(prev, standingShatterPct(daysStanding))`).
- **Caller chain (source-verified):** agronomy Night → `advanceCropStandTick`
  writes `stand.shatterPct` → scoring `computeNav`/`forcedLiquidationBreakdown`
  → `cropAssetValues` → `growingCropValueCents`. The harvest path
  (`crop-completion-harvest.ts#applyHarvestCompletion`) does apply
  `harvestShatterFactor` to `harvestedYieldPerAcre`, so the value disappears
  only when a harvest is booked — a never-harvested stand keeps the inflated
  mark.
- **Persisted before/after:** before, a mature corn stand with
  `biologicalYieldPerAcre = 210 bu/ac` (40 ac) and `shatterPct = 0`. After 200
  standing days (e.g., day 365→730, or day 300→500), `shatterPct ≈ 80`; the
  total harvestable yield at the same curve would be 20% of biological. The
  `growingCropValueCents` mark is still computed from
  `biologicalYieldPerAcre × acres × netPrice` (net price =
  460−92 = 368¢/bu), i.e. `3,091,200¢` at 210 bu/ac, with no shatter
  reduction. With forced liquidation the same bucket is only haircut 0.85
  (`2,627,520¢`), still far above the ~618,240¢ a 20%-remaining harvested crop
  could fetch.
- **Ledger/NAV effect:** no ledger posting is made for standing crops; the NAV
  score is overstated by the ignored shatter. This is the prompt's "mature
  unharvested corn stand must not become a phantom cash crop".
- **Evidence class:** source-verified; arithmetic source-derived.
- **Severity:** High — a required valuation consequence is missing on the score
  path (not just a display readout).
- **Exact fix:** in `growingCropValueCents`, multiply the current cut value by
  `(1 − clamp(stand.shatterPct ?? 0, 0, 100) / 100)` when
  `stand.stage === 'mature'` (or whenever `shatterPct > 0`); alternatively
  derive the factor with the same `shatterLossFactor(20, daysStanding)` curve
  used in `advanceCropStandTick` and apply the existing `harvestDelayDays`
  moisture cap. Keep the clamp at 0..1 and apply it once; harvest already
  consumes `stand.shatterPct` implicitly via `daysDelayed`, so the value leaves
  the `growing` bucket when the stand is cleared. Also apply it in
  `zoneCropValues` / `zone-observability.ts` (which call the same helper).
- **Positive regression:**
  - 40-acre corn stand, `biologicalYieldPerAcre=210`, `netPrice=368¢/bu`,
    `shatterPct=0`: `growingCropValueCents` = `3,091,200¢` (unchanged).
  - Same stand with `shatterPct=80`: value = `618,240¢`; the forced mark is
    `85%` of that.
  - Harvest the stand (at the same 80% shatter): lot bushels reflect the same
    reduction and the `growing` bucket is 0.
- **Negative regression:**
  - A failed stand (`stage:'failed'`) is 0 before and after the change.
  - A stand inside the same field with `shatterPct` absent/0 is unchanged
    (legacy golden hash for zero-shatter states stays identical).
  - A perennial block is unaffected (different valuation helper).

---

## F4 (Medium) — Corn has no catalog harvest-window gate and no pre-window alert; only generic shatter/moisture prices a late cut

- **Where:** `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` (lines
  55–95: only `dry_bean`, `sugar_beet` or `year_offset >= 1` return
  `OUTSIDE_HARVEST_WINDOW`); `src/farmbench/engine/crop-completion-harvest.ts`
  (`harvestDelayDays`, `harvestShatterFactor`); `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`
  (advisory only, evaluated at the harvest call).
- **Caller chain:** `harvest_field` → `createHarvestWorkOrder` →
  `harvestWindowBlock` returns `null` for corn, so the stand is harvested on any
  mature day inside/outside Sep 20–Nov 10. `outsideCatalogWindowWarning` is
  attached to the response only when a cut is already booked; `observe-alerts.ts`
  has no corn harvest-window alert (only standing-shatter after ≥5%).
- **Persisted before/after:** a corn stand can be cut on day 263 (Sep 20) or
  day 314+ (Nov 10+) with no `OUTSIDE_HARVEST_WINDOW` refusal; the persisted
  lot gets the generic `daysDelayed` shatter/moisture losses. The catalog harvest
  window is reported only on the tool response.
- **Ledger/NAV effect:** generic losses exist, but the catalog window itself
  does not gate or warn before the cut; a late harvest is only a surprise at the
  tool call. This weakens the "mistimed harvest" consequence but does not erase
  it.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** include the corn-family date ranges in `harvestWindowBlock`
  (e.g., require the crop's `harvest.kind === 'date_range'` and return
  `OUTSIDE_HARVEST_WINDOW` for corn and `corn_early`, with a bounded
  `harvestWindowOverride` acknowledgement if early/late cutting is intended);
  add a pre-window observation/deadline (from `catalogCrop.harvest.window`) and
  a `crop:harvest_window` alert naming `harvest_field`. Keep the existing
  shatter/moisture settlement so the override still carries real loss.
- **Positive regression:**
  - Harvest corn on day 314 (Nov 11): `OUTSIDE_HARVEST_WINDOW` with window data
    and `enablingTool: harvest_field`; with a valid override the lot still gets
    the shatter/delay loss.
  - The `get_field_status`/observation for a mature corn stand within 10 days of
    Nov 10 names the deadline and `harvest_field`.
- **Negative regression:**
  - A harvest on day 280 (inside Sep 20–Nov 10) is accepted as today.
  - `corn_early` uses its own Sep 5–Oct 15 window, not corn's.
  - `harvestWindowBlock` remains no-op for a crop with an open/unknown window.

---

## F5 (Medium) — Corn planting-window deadlines are absent from `buildObservation` and `get_field_status`; only `get_upcoming_obligations` exposes them

- **Where:** `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`
  + `#deadlineObservation`; the only caller is
  `src/farmbench/tools/registry/finance.ts` line ~1232
  (`get_upcoming_obligations`) — grep confirms no call from
  `src/farmbench/engine/observe.ts#buildObservation`. `get_field_status`
  (`registry/observability.ts`) has no planting-window field.
- **Caller chain:** an agent in the round loop sees `Observation.deadlines` built
  from other domains; `plantingWindowDeadlines` only runs if the agent explicitly
  calls `get_upcoming_obligations`. A fallow field with no zone/history crop id
  also has no candidate crop, so even that tool produces no opening deadline.
- **Persisted before/after:** no state change; it is a readout gap. After a
  prior harvest, the next year's planting deadline exists in
  `get_upcoming_obligations` but not in the per-round observation.
- **Ledger/NAV effect:** none directly; an agent can miss the late-planting
  window, producing downstream yield/coverage loss.
- **Evidence class:** source-verified.
- **Severity:** Medium (actionable deadline missing from the primary loop).
- **Exact fix:** in `observe.ts#buildObservation`, merge
  `deadlineObservation(state)` into `publishedDeadlines` (keeping the
  `basis:'state-derived'`, `settlementInput:false` labels); project the next
  crop's `optimalWindows`/`finalPlantingRunDay`/`lateTiers` into
  `get_field_status` for each field using `plantingWindowsForCrop`; set
  `enablingTool: 'plant_field'`, `replantTool: 'get_replant_advice'`. Use a
  catalog-configured crop hint (e.g., previous crop/history) for a fallow field
  so the first planting also gets a deadline.
- **Positive regression:**
  - A field after a prior corn harvest reports a `planting_window` deadline at
    day 151 with the late tiers and `plant_field` in `Observation.deadlines`
    before day 151.
  - `get_field_status` includes `plantingWindow` (catalog optimal plus final
    day) for an empty field with a prior crop.
- **Negative regression:**
  - A field with an active corn stand does not emit a duplicate planting deadline.
  - An out-of-window deadline after day 151 is not silently re-issued as if
    still fresh (use the existing overdue semantics).

---

## F6 (Medium) — Harvest history is written under the harvest year rather than the stand's planting year, mis-dating an unharvested stand harvested after rollover

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear`
  (lines 465–480) and both calls at lines ~505 and ~531 pass
  `completedClock.yearIndex`; `src/farmbench/engine/field-history.ts#withFieldHistory`.
- **Caller chain:** `applyHarvestCompletion` reads the stand's `plantingYear`
  but calls `withHarvestHistoryOncePerCropYear(field, crop.id,
  completedClock.yearIndex, harvestedYieldPerAcre)`. If a corn stand planted in
  year 0 is not cut until year 1, the `fieldHistory` row is `{cropId:'corn',
  yearIndex:1}` instead of year 0. If the field is then replanted in year 1,
  `rotationAcceptance`/`consecutiveCornSeasons` read the wrong year sequence.
- **Persisted before/after:** before, `cropStand.plantingYear = 0`; after the
  late harvest, `field.fieldHistory` contains the corn row at `yearIndex:1`,
  and the year-0 season is gone. `harvestSummaries` also uses the completion
  year (`upsertHarvestSummary` with `yearIndex` from the completion), so the
  recap may also attribute a carryover crop to the later year.
- **Ledger/NAV effect:** none direct; the rotation/continuous-corn penalty and
  field-history recap are off by one year, changing next-season yield and
  allowing a double-corn sequence to look like a single year.
- **Evidence class:** source-verified.
- **Severity:** Medium.
- **Exact fix:** pass `stand.plantingYear` into
  `withHarvestHistoryOncePerCropYear` and the `withFieldHistory` key for the
  grain path; keep `completedClock.yearIndex` only for the ledger memo (or
  store both a `plantingYear` and `harvestYear` in the history record if the
  schema allows). In `upsertHarvestSummary`, use the stand's planting year if a
  cross-year harvest should be attributed to the crop year, or document that
  the recap is harvest-year based. Also add an absolute `harvestOrdinal` so
  rotation does not rely on the crop-year field.
- **Positive regression:**
  - Plant corn on day 300 year 0, harvest on day 120 year 1: the field-history
    row is `yearIndex:0` (or a row that carries the planting year); planting
    corn again in year 1 sees the prior corn and applies the
    `continuousCornYieldFactor` and `rotationPathogenPressure`.
  - `harvestSummaries` year attribution matches the planted crop year.
- **Negative regression:**
  - A normal same-year corn plant/harvest still writes the single current-year
    row (no duplicate).
  - A two-year rotation corn→soybean keeps its correct year order in
    `fieldHistory` and `rotationAcceptance`.

---

## F7 (Low) — Corn has no crop-specific zero-payable refusal row; mycotoxin-suspect corn is discounted to `sample` rather than refused

- **Where:** `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` (lines
  2493–2590 handle `dry_bean` and `barley` only; no `corn` branch);
  `src/farmbench/engine/drying.ts#effectiveGradeForLot` (line ~1474) returns
  `sample` when `mycotoxinRiskIndex >= 50`;
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` applies
  `GRADE_DISCOUNTS.sample = 0.15`.
- **Caller chain:** every outlet (spot/elevator/direct) reads
  `effectiveGradeForLot` → `settledLotPriceCents`; a `sample` corn lot pays
  85% of the market base. Only a persisted `refusalReason` triggers a
  zero-payable `SaleRefusal`.
- **Persisted before/after:** a warm wet corn bin with `mycotoxinRiskIndex ≥ 50`
  has `effectiveGradeForLot='sample'`; no lot field is set to zero-pay; the
  discount is applied at sale. No caller can upgrade the lot.
- **Ledger/NAV effect:** sale proceeds are reduced, not zero; no cash mint. The
  prompt's "sample-grade/mycotoxin refusal" gate is only partially met (discount
  rather than refusal).
- **Evidence class:** source-verified.
- **Severity:** Low (policy/coverage gap; no bypass or mint).
- **Exact fix (if refusal is intended):** add a `corn` branch to
  `cropQualityRefusal` for `mycotoxinRiskIndex` / `donRiskPct` at or above the
  published `MALTING_DON_REJECT_RISK_PCT`/sample threshold, returning
  `{ grade:'sample', zeroPayable:true }` for designated feed-only outlets while
  leaving a discounted spot outlet available if the design permits; otherwise
  document corn as discount-only and keep `MYCOTOXIN` disclosure.
- **Positive regression:**
  - A corn lot with warm wet storage reaching index 50 and a persisted
    `refusalReason` → `effectiveGradeForLot='sample'`, `spotQuoteForLot` refusal
    with disposal; no cash minted at any outlet.
  - A clean corn lot remains US No. 1 and sells at the full market quote.
- **Negative regression:**
  - The existing `dry_bean`/`barley` zero-payable branches are unchanged.
  - A corn `sample` lot from a clean-but-low-grade harvest still gets the
    0.15 discount (not zero) when no mycotoxin refusal is set.

---

## Cross-finding regression pairing

- The positive/negative pairs above are paired per finding and cover N1–N7 and
  P1–P3 from the prompt: N1/F2, N2/F1+F3, N3/Gate 8, N4/Gate 8, N5/Gate 4,
  N6/F1+F3+F6, N7/Gate 8; P1/F2, P2/F1, P3/Gate 8.
- Each regression is written against **exact public calls and state/ledger/NAV
  assertions**. They are proposed test specifications; no test was executed in
  this audit (this prompt forbids running tests).
