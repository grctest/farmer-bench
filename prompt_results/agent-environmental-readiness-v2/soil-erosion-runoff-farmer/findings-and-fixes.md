# Findings and fixes - soil erosion and runoff (re-audit)

Severity-ranked. Evidence is labelled **source-verified**, **committed-artifact**
or **historical**; **no runtime probe, test run or 365-day season was executed**
for this re-audit. Static re-audit of the current working tree after
remediation.

## Dispositions of the previous audit's findings

| Previous id | Previous finding | Verdict against current code | Evidence |
|---|---|---|---|
| MH1 | Bare unmanaged ground exempt from erosion and runoff | **Still present** | `agronomy-field-weather.ts:153-156,355`; `soil.ts:1407-1412`; `agronomy.ts:1508-1530` - now H1 |
| M1 | "Annual" rain synthesized from one day's rain | **Still present** | `agronomy.ts:1511` - now M1 |
| M2 | Erosion debit silent and unprojected | **Partially resolved** | `get_erosion_status` + erosion alert added (`observability.ts:2519-2563`; `observe-alerts.ts:1250-1261`), but the debit still posts no notice/ledger line and the yield-memory channel is absent from `yieldLimiters` - residual M3, L5 |
| M3 | Slope has only three values and ignores field geometry | **Still present** | `soil.ts:1373-1381`; persisted zone slope at `advanced-systems.ts:2684` is never read - now M2 |
| L1 | P/K runoff transport saturates at 25 mm | **Still present** | `soil.ts:1453-1456` - now L1 |
| L2 | One complaint kind and magnitude for erosion and manure runoff | **Still present** | `community.ts:606-613` (no cause/field), `1275-1286` - now L2 |

## Resolved since previous audit

- `applyErosionSoilDebit` is no longer dead code: it runs in the agronomy
  Night pass and mutates the persisted soil on every Night
  (`src/farmbench/engine/agronomy.ts:1532-1540`).
- Settlement no longer bypasses the conveyance-aware waterway seam: it calls
  `waterwaySedimentLossForField` (`agronomy.ts:1516-1523`) rather than the raw
  sediment curve.
- Two registered observe tools now surface the lens:
  `get_erosion_status` and `get_drainage_risk`
  (`src/farmbench/tools/registry/observability.ts:2449-2563,2916-2917`), and
  the erosion alert names `get_erosion_status` (`observe-alerts.ts:1250-1261`).
- Agent-visible runoff in `get_erosion_status` now routes through
  `runoffForField` with state-derived slope (`observability.ts:2536-2539`).
- The prompt's claim that "one `runoffForField` authority now serves both
  reads" is **only partially true**: `src/farmbench/engine/observe-views.ts:3585-3605`
  still re-derives slope and cover inline and calls
  `phosphorusPotassiumRunoffKgHa` directly. Recorded as M4, not as resolved.
- The prompt's remaining caveat is verified: the published lens is a
  starting-pool soil proxy and the three reference seeds are unprofitable
  (M6, stage 6).

## Open findings

### High

#### H1. Bare unmanaged ground is exempt from erosion, P/K runoff, the erosion yield penalty and complaints

- **Evidence (source-verified):**
  - `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
    lines 153-156:
    `managedField = cropStand !== undefined || residueKgHa !== undefined || erosionLossKgHa !== undefined`;
    line 355 gates the per-tick runoff on it.
  - `src/farmbench/engine/soil.ts#runoffForField` lines 1407-1412 repeats the
    same gate (plus an explicit `residueKgHa` input) and returns
    `{phosphorusKgHa: 0, potassiumKgHa: 0}` when unmanaged.
  - `src/farmbench/engine/agronomy.ts#createAgronomySystem` lines 1508-1515
    compute a zero erosion rate when unmanaged, lines 1524-1526 keep the stale
    value, and lines 1527-1530 zero the nightly debit.
  - `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` line 384 prices
    `erosionLossKgHa`, but it is passed only when defined
    (`agronomy.ts:1834-1842`), so unmanaged fields also skip the up-to-15%
    yield penalty.
  - `src/farmbench/engine/community.ts#causalComplaintSignals` lines 1275-1277
    counts only fields with `erosionLossKgHa > 25`; unmanaged fields are 0.
  - Opening fields carry no residue or erosion record
    (`src/farmbench/engine/state/field-state.ts:82,117` are optional and
    `scenario.ts` writes neither), so a freshly worked bare field is exactly
    the exempt case.
- **Impact:** the highest-erosion state pays nothing and draws no complaint.
  The agent is economically rewarded for leaving ground bare until planting,
  and a never-cropped field is permanently exempt. It is also a physics
  inversion: slope and soil exist regardless of a stand.
- **Fix:** remove the managed gate from the erosion/runoff physics. Compute
  `erosionRateKgHa` and `runoff` for every field using
  `coverFractionForField(field)` (0.1 bare) and residue 0 when absent, and
  debit on the same basis. Keep a gate only for stand-history writes
  (`cropStand.soilLostKgHa`) and, if a "has been farmed" notion is wanted for
  the complaint, add it explicitly to the signal instead of reusing the
  physics gate.

#### H2. The runoff-complaint threshold (25 kg/ha) is below the reachable minimum of any managed field, so the complaint fires every 7 days regardless of conservation

- **Evidence (source-verified):**
  - `src/farmbench/engine/community.ts#causalComplaintSignals` line 1276:
    `(field.erosionLossKgHa ?? 0) > 25`.
  - `#applyCommunityComplaintEvents` lines 1698-1732 files it on the Night
    pass (`src/farmbench/engine/finance/lifecycle-night.ts:19`) with a 7-day
    per-kind cooldown (lines 1700-1706).
  - Minimum reachable rate for a cropped managed field:
    `soil.ts#erosionLossKgHaPerYear` (1246-1260) with slope 1
    (`#slopePctForField`, 1373-1381), rain 900 (`agronomy.ts:1511`), cover 0.8
    and residue >= 4,000 (`#coverFractionForField`, 1383-1391), and no-till
    0.25 (`tillage-policy.ts:42-48`):
    `2,000 x (0.2 + 1*0.12) x (900/800) x max(0.05, 1 - 0.7*0.8 - 0.25*1) x 0.25`
    = `2,000 x 0.32 x 1.125 x 0.19 x 0.25` = **34.2 kg/ha/yr > 25**.
    A residue-only (unplanted but managed, full residue) field is ~97 kg/ha/yr.
    There is no reachable configuration below 25.
  - `erosionLossKgHa` is an annual rate, not a season loss
    (`field-state.ts:116-117` documents it as such), so 25 kg/ha/yr is far
    below any tolerable soil-loss band (T is thousands of kg/ha/yr).
- **Impact:** every managed field triggers a `runoff` complaint weekly, so
  ground cover cannot change the externality feedback. Magnitude is
  `min(1.5, 0.6 + 0.2*count)` (line 1284) and each complaint docks
  `round(12 x 0.6 x magnitude)` standing (6 at one field, 11 at five;
  `#complaintStandingDelta`, 191-198). Combined with H1, the cheapest way to
  avoid complaints is not to manage a field. `respond_to_complaint` becomes a
  fixed-cost treadmill rather than a response to damage.
- **Fix:** compare against a cover-conditioned, reachable benchmark instead of
  a flat 25. For example file only when the field's rate exceeds
  `3 x bestPracticeRate(field)` where `bestPracticeRate` is
  `erosionLossKgHaPerYear` at no-till + the field's maximum reachable cover, or
  gate on the settled P/K runoff loss (`runoffForField` returning a non-zero
  loss) rather than on the erosion rate. At minimum raise the threshold above
  the no-till/max-cover floor (e.g. 500 kg/ha/yr) and publish it in
  `get_erosion_status`.

### Medium

#### M1. "Annual" rain fed to the erosion rate is synthesized from one day's rain

- **Evidence (source-verified):** `src/farmbench/engine/agronomy.ts:1511`:
  `annualRainMm: 900 + localWeather.precipMm * 10`. A dry day reads 900 mm/yr,
  a 30 mm day reads 1,200 mm/yr, and the value changes every tick.
- **Impact:** the erosion rate is mostly a constant and reacts to one day's
  rain instead of the season. The field already persists `seasonPrecipMm`
  (`field-state.ts:266`, accumulated by `weather.ts#nextFieldRainAccumulator`
  at `agronomy.ts:1564-1566`) and the observation already publishes the Ames
  anchor gap (`observe-views.ts:3631-3639`).
- **Fix:** pass the season-aware input:
  `annualRainMm: AMES_ANCHOR.annualPrecipitationMm + amesPrecipitationAnchorGapForSeason(field.seasonPrecipMm ?? 0, context.completedClock.day)`
  (`src/farmbench/engine/calibrated-weather.ts:55-68`), and expose the basis in
  `get_erosion_status`.

#### M2. Slope authority ignores the persisted field and zone slope

- **Evidence (source-verified):** `src/farmbench/engine/soil.ts#slopePctForField`
  (lines 1373-1381) reads only `field.soilClass`
  (`startsWith('C') ? 6 : startsWith('B') ? 3 : 1`). `FieldState.slopePct`
  exists (`field-state.ts:370`) but has no writer or reader.
  `ZoneState.slopePct` exists (`field-zones.ts:371`) and is validated and
  persisted by `define_management_zones`
  (`src/farmbench/tools/registry/advanced-systems.ts:2684,2586-2588`), yet no
  erosion/runoff reader consumes it. The field observation re-implements the
  same soil-class ternary inline (`observe-views.ts:3586-3590`).
- **Impact:** two C-class fields of different geometry erode identically,
  while the agent's own zone slope map is write-only. Conservation on flat
  ground gets no differential.
- **Fix:** make `slopePctForField` accept `{soilClass, slopePct?, zones?}` and
  prefer an acre-weighted mean of `zones[].slopePct`, then `field.slopePct`,
  then the soil-class fallback; publish `slopeSource: 'zone' | 'field' |
  'soil-class-proxy'` in `get_erosion_status`/`get_drainage_risk`.

#### M3. The erosion debit is still silent and its yield channel is invisible

- **Evidence (source-verified):** the debit at `agronomy.ts:1532-1540` writes
  soil with no notice or ledger entry; a grep for `EROSION` finds no notice
  code. `soilMemoryYieldFactor` is a settlement input
  (`agronomy.ts:1834-1842`) but is absent from the harvest explain block's
  `yieldLimiters` (`observe-views.ts:3278-3326`). `get_field_status` shows the
  rate but not the per-night debit.
- **Impact:** the agent sees a yield outcome but cannot attribute any of it to
  erosion, and cannot see what the Night removed.
- **Fix:** push a Night notice (or a bounded `erosionDebits` ledger line on the
  field) from the `ErosionSoilDebit` result carrying P/K/N/OM lost; add an
  `erosion-memory` limiter to `harvestExplainView` using the same
  `soilMemoryYieldFactor` erosion term, marked `advisoryOnly` only for the
  attribution (the factor itself is settlement).

#### M4. Field observation duplicates the runoff authority and disagrees with settlement on unmanaged fields

- **Evidence (source-verified):** `src/farmbench/engine/observe-views.ts:3585-3605`
  recomputes `slopePct` and `coverPct` inline (copies of
  `slopePctForField`/`coverFractionForField`) and calls
  `phosphorusPotassiumRunoffKgHa` directly, bypassing
  `runoffForField`'s managed gate (`soil.ts:1407-1412`). Settlement and
  `get_erosion_status` return zero runoff for unmanaged fields; the observation
  can report a non-zero `runoffPKgHa`. `lat.md/precision-agronomy.md:93`
  claims `runoffForField` is "the shared erosion/runoff basis used by
  settlement, status tools and field observation", which is not true of this
  read.
- **Impact:** two agent-visible numbers for the same field disagree, and the
  duplicated formula will drift the next time slope/cover changes.
- **Fix:** replace the inline block with
  `runoffForField({field, precipMm: weatherView.precipMm})` (and import the
  two helpers if any of their values are still displayed), so the observation,
  the status tool and settlement share one gate and one formula.

#### M5. Waterway condition and fraction are inert in play

- **Evidence (source-verified):** `install_tile` initialises
  `waterwayFraction: 0` and echoes any caller value as ignored
  (`src/farmbench/tools/registry/field-work.ts:1423-1437`). No tool raises the
  fraction or repairs condition: `repair_tile` calls
  `tile-drainage.ts#repairTileBlowout` (592-600), which restores only
  `tileCondition`; blowout is the only writer of `waterwayCondition`
  (`#applyTileBlowout`, 573-589). With fraction 0,
  `waterwaySedimentLossKgHa`'s exposure `1 - fraction*condition` is always 1
  (lines 631-636), `waterwayConveyanceShare` is always 0 (362-366), and
  `waterwayAnnualMaintenanceCents` is always 0 (669-673). The degraded-vs-sound
  behaviour exists only in a test fixture with `waterwayFraction: 0.1`
  (`tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:272-286`).
- **Impact:** the "maintained waterway reduces sediment" lever the docs and
  `get_drainage_status` advertise cannot be exercised; the waterway term is
  just `rain x slope x 2` and condition is a permanently decaying, unrepairable
  display value.
- **Fix:** give tile installation a non-zero design `waterwayFraction` (or a
  priced waterway build action), restore `waterwayCondition` in
  `repairTileBlowout` (e.g. to `max(0.8, condition)`), and register a priced
  maintenance action that charges `waterwayAnnualMaintenanceCents`; otherwise
  remove the conveyance discount and condition field from the readouts.

#### M6. The published lens for this prompt is an unmarked starting-pool fertility proxy

- **Evidence (source-verified + committed-artifact):**
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:790-796` defines
  `soil-erosion-runoff-farmer` as `soilLens('soil.organicMatterPct + N',
  FERTILE, DEPLETED, ['conserved','eroded'])` - a patch of the first field's
  soil pools, with no cover, slope, residue or tillage arm. It shares that
  exact transform with six other `soilLens` entries (lines 783-789, 804-810,
  811-817, 825-831, 836-842, 859-865). `docs/reference/scripted-year-baseline.json` reports
  `deltaCents: 142479` with the same `carefulHash`/`controlHash` as **ten
  other lens rows** (11 in total share the careful hash `0f6958...`:
  rainfall-regime, flood-waterlogging, soil-texture, nutrient-sufficiency,
  dryland-water-stress, wind-drift, drought-pasture, storm-tile-blowout,
  irrigation-winterisation, spatial-convective-rain) and no `proxy` marker.
  Neither `ENVIRONMENTAL_LENSES`
  (`lifecycle-drivers-environmental.ts:22-28`) nor
  `PAIRED_ENVIRONMENTAL_LENSES` (1827-1860) contains an erosion lens.
- **Impact:** the only committed, priced evidence for this prompt would pass
  even if the erosion code were deleted. The agent-comparison claim ("erosion
  awareness pays") is not measured.
- **Fix:** add a lens whose transform sets a stand + residue/cover (and a
  control arm at bare conventional) on a sloped field and runs a short horizon
  so `erosionLossKgHa`, the debit and `soilMemoryYieldFactor` differ; or, if a
  proxy must stay, wrap the existing spec in `proxyLens(...)`, rename the seam
  to "starting soil fertility (erosion proxy)", and stop citing it as erosion
  evidence.

#### M7. Responding to a runoff complaint deletes the notice that suppresses re-filing, so the response can re-arm the complaint

- **Evidence (source-verified):**
  `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` suppresses
  a new causal complaint only while a `COMPLAINT_RUNOFF` notice newer than
  seven days exists (lines 1700-1706). `respond_to_complaint` deletes that
  notice (`src/farmbench/tools/registry/community.ts:1867-1869`) and
  `consumeComplaintRecord` deletes the backing record
  (`community.ts:671-695`).
- **Impact:** because the signal is permanent (H2), the Night after a response
  files a fresh complaint: responding converts a weekly -6 standing into a
  nightly -6 plus the mitigation cost, so the mechanics reward ignoring
  complaints.
- **Fix:** keep the complaint notice and mark it responded (for example a
  `respondedDay` field) instead of deleting it, or drive the cooldown from a
  persisted per-kind/neighbour `lastComplaintDay` that a response does not
  clear.

### Low

#### L1. P/K runoff transport saturates at 25 mm runoff depth

- **Evidence (source-verified):** `src/farmbench/engine/soil.ts:1453-1456`:
  `Math.min(1, transportDepth / 25)`.
- **Impact:** with `precip/4` per tick this needs a 100 mm day to saturate, so
  it is rarely binding, but above it storms are indistinguishable.
- **Fix:** extend the curve (e.g. `Math.sqrt(Math.min(1, depth/25))` or a 50 mm
  knee) and re-calibrate the 0.02 loss coefficient so a 50 mm storm loses more
  than a 25 mm one.

#### L2. One complaint kind and magnitude for erosion and manure runoff, with no cause or field

- **Evidence (source-verified):** `ComplaintDetail`
  (`community.ts:606-613`) carries only kind/magnitude/recordKey/source;
  `causalComplaintSignals` merges `erodingFields` and `manure_runoff`
  violations into one `runoff` magnitude (1275-1286).
- **Impact:** the agent cannot tell which cause or field to fix from the
  complaint alone.
- **Fix:** add `cause: 'erosion' | 'manure'` and the driving `fieldIds` to
  `ComplaintDetail` (keep the single `runoff` kind), persist them on
  `ComplaintRecord`, and echo them in the notice and `respond_to_complaint`
  result.

#### L3. Erosion-debit loss fraction is an undocumented override and the structured losses are discarded

- **Evidence (source-verified):** `agronomy.ts:1531` passes
  `min(0.002, nightlySoilLossKgHa / 100_000)`; `applyErosionSoilDebit`'s own
  default for the same nightly input would be `nightly/20_000` (`soil.ts:1509`),
  so the live debit is 5x smaller than the helper design, and the 0.002 cap
  never binds (max reachable nightly ~15 kg/ha). Only `.soil` is consumed at
  the call site; `ErosionSoilDebit.losses` is dropped.
- **Impact:** the topsoil/P/K/OM channel is tiny compared with the up-to-15%
  yield-memory channel, with no documented calibration.
- **Fix:** calibrate the per-night fraction against a published annual target
  (e.g. "2% of the pool per 2,000 kg/ha/yr") and name the constant in
  `soil.ts`; surface the returned `losses` in the notice from M3.

#### L4. `get_erosion_status` mixes a season total with an annual rate and mislabels cover

- **Evidence (source-verified):**
  `src/farmbench/tools/registry/observability.ts:2548`:
  `soilLostKgHa: standSoilLostKgHa + fieldErosionLossKgHa` adds the
  season-cumulative stand loss to the annual field rate (they converge at year
  end, so the sum roughly doubles). Line 2552: `coverPct` is
  `coverFractionForField` (0.1-0.8), not a percentage. Line 2558:
  `enablingTool: 'get_soil_report'` points at the soil-test reader, not an
  erosion action.
- **Fix:** report the two quantities separately (already done for
  `standSoilLostKgHa`/`fieldErosionLossKgHa`) and drop the sum or rename it
  `soilLostPlusRateKgHa`; rename `coverPct` to `coverFraction`; point
  `enablingTool` at `set_tillage_system` or `get_field_status`.

#### L5. The erosion alert fires at > 0 rather than at a decision threshold

- **Evidence (source-verified):** `observe-alerts.ts:1250-1261` fires when
  `erosionLossKgHa > 0` or `cropStand.soilLostKgHa > 0`. For a managed field
  the rate is always positive, so the alert is permanently on for every
  managed field and carries no differential.
- **Fix:** fire at the complaint/decision threshold (see H2) or when the rate
  rises above the field's best-practice floor, and include the rate, cover
  fraction and P/K loss in the alert data.

#### L6. The new observe tools are missing from the tool catalog and the strict-schema arg surface

- **Evidence (source-verified):** `get_erosion_status`/`get_drainage_risk` are
  registered (`observability.ts:2916-2917`) but absent from
  `lat.md/tool-catalog.md:15`; neither has an entry in
  `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` or
  `#AUDITED_TOOL_ARG_KEYS`, so under `FARMBENCH_STRICT_SCHEMAS=1`
  (`src/farmbench/runner/tool-validation.ts:144`) `handlerArgSurfaceFor`
  returns an empty set and `fieldId` is not an admissible argument
  (`input-schema-fallbacks.ts:680-698`). In the default mode `fieldId` works
  only because `COMMON_TOOL_ARG_KEYS` merges it (line 1199-1206).
- **Fix:** add both tools to the catalog paragraph and record
  `fieldId`/`field_id` as honoured in `TOOL_ARG_KEYS_BY_NAME` (or
  `AUDITED_TOOL_ARG_KEYS` with source evidence).

## Checked and working

- `runoffForField` is slope/cover-aware and used by settlement and
  `get_erosion_status`; `slopePctForField` and `coverFractionForField` are
  state-derived (not caller inputs).
- `applyErosionSoilDebit` is live in the agronomy Night pass and pool-capped.
- `waterwaySedimentLossForField` is routed from a tile-drained field's runoff
  and slope - though the conveyance discount is always zero in play (M5).
- The `runoff` complaint is causal, standing-affecting, cooldown-bounded and
  answerable through `respond_to_complaint`.
- Tillage policy multipliers reach the erosion rate, and
  `set_tillage_system` / till work orders are registered tools.
- Tile drainage writes soil water through the single `updateSoilWithFlux`
  path (`agronomy-field-weather.ts:309-326`).
