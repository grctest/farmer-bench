# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md`.
Evidence classes: `source-verified` and `runtime-probed` (fixed seeds 1 and 2;
outputs in `probes/`). Findings are ranked by severity.

## Finding 1 — High: controlled outlet drains *more* than an open outlet, not less

- **Where:** `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`
- **What:** `excessMm = Math.max(0, waterMm - fieldCapacityMm * (1 - retention))`.
  A non-zero retention *lowers* the water level at which tile drainage starts
  (retention 0.6 → threshold 80 mm instead of 200 mm). With the capacity capped
  by `effectiveDrainageCoefficientMmPerDay` (7.8 mm/day), a controlled outlet
  drains from 80 mm up and dries the profile toward the 152 mm tile floor.
- **Evidence:** `probes/probe-physics.seed1.out` — dry day 100, water 190 mm:
  free 188.325 mm after the tick, controlled 186.375 mm, controlled pure drain
  1.95 mm vs 0 for free. At 199: 197.325 vs 195.375. The same inversion makes the
  seed-2 controlled field peak 159.55 mm vs 177.45 mm open.
- **Fix:** keep the drainage threshold at field capacity and reduce the drainable
  amount by `(1 - retention)`, e.g.
  `excessMm = Math.max(0, waterMm - fieldCapacityMm)` and pass the retention to
  the capacity (`effectiveCoefficient * (1 - retention)`), or raise the threshold
  to `fieldCapacityMm * (1 + retention)`. Never subtract retention from the
  threshold.

## Finding 2 — High: retention is zeroed whenever the field is wet

- **Where:** `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`,
  called from `src/farmbench/engine/agronomy-field-weather.ts:295`.
- **What:** the live caller passes
  `{waterMm: field.soil.waterMm + precipitationMm, fieldCapacityMm}` and the
  helper returns `0` whenever `waterMm >= fieldCapacityMm`. The growing
  retention term (0.35 → 0.60) therefore only applies when the soil is dry,
  while a wet period (the lens's subject) gets no retention at all.
- **Evidence:** `probes/probe-retention.seed1.out` — `wetnessOverride`:
  belowCapacity 0.6, atCapacity 0, aboveCapacity 0.
- **Fix:** remove the instantaneous zero override; implement a graded release
  only above a distinct, published drain trigger (e.g. `waterMm >= 1.0 ×
  fieldCapacityMm` → release fraction), and ensure the retention factor is still
  applied to the capacity term while at field capacity.

## Finding 3 — High: the growth curve never reaches the effective coefficient or readouts

- **Where:** `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`
  and `#outletControlFactor`; callers in `tools/registry/infrastructure.ts:1105`,
  `tools/registry/observability.ts:703,2657,2865`,
  `engine/observe.ts:6108`, `engine/observe-views.ts:5661,5736`,
  `engine/scoring.ts:833`, `engine/spatial/grid-tick.ts:963`.
- **What:** `effectiveDrainageCoefficientMmPerDay(field)` passes no `currentDay`
  to `outletControlFactor`, which falls back to `field.outletSetDay` (age 0) →
  retention 0.35 → factor 0.65. A controlled field therefore always reports
  12 × 0.65 = 7.8 mm/day, while `retentionPct` grows to 60% (age-60 value would
  be 4.8). Every readout and the NAV tile valuation disagree with the retention
  display.
- **Evidence:** `probes/probe-retention.seed1.out` `dispatcherReadouts`:
  day 26/60 `retentionPct: 60`, `effectiveDrainageMmPerDay: 7.8`; pure
  `dayAwareControlledAtDay60 = 4.8`.
- **Fix:** add an optional `currentDay` parameter to
  `effectiveDrainageCoefficientMmPerDay`/`outletControlFactor` and thread
  `state.clock.day` (or the tick's clock day) through every caller above.

## Finding 4 — High: trafficability gates disagree with the settled field flag

- **Where:** `src/farmbench/tools/registry-work-orders.ts:1097-1100`,
  `src/farmbench/tools/registry-work-order-planting.ts:921-929` and `1901-1909`,
  vs `src/farmbench/engine/agronomy.ts:1500-1509` and
  `src/farmbench/engine/tile-drainage.ts#tileReopensField`.
- **What:** agronomy sets `field.trafficable = true` when `tileReopensField`
  succeeds, but the work-window order gate calls
  `workWindowGateForOrder(state, operation, isTrafficable(field.soil) || trafficOverride)`
  (raw soil) and the planting gate additionally requires
  `soilTrafficabilityReason(field.soil) === 'trafficable'`. A tiled field that
  reads trafficable is still refused; purchase/harvest and planting also disagree.
- **Evidence:** `probes/probe-reopening.seed1.out` at water 199: `trafficable:
  true`, `trafficabilityReason: "saturated"`, `workWindowWithRawSoil:
  "TRAFFICABILITY"`, `workWindowWithFieldFlag: "OK"`, `plantCode:
  "FIELD_NOT_TRAFFICABLE"` (`soilTrafficBlock: "saturated"`).
- **Fix:** use one authority (`field.trafficable`, or a shared
  `fieldTrafficableForWork(field)` that includes `tileReopensField`) in
  `workWindowGateForOrder`, and remove the duplicate raw-soil check from both
  `createPlantWorkOrder` gates. Apply the same rule to harvest.

## Finding 5 — High: outlet management is an immediate NAV loss with no payoff

- **Where:** `src/farmbench/engine/scoring.ts#fieldTileValueCents` (823-848,
  included in `structures` at 883-891).
- **What:** installed tile is valued at
  `installCost * acres * condition * (effectiveCoefficient / design)`, so
  setting `controlled` cuts the tile's NAV by 35% (12 → 7.8) and `block` by 75%
  (12 → 3). Because the retention physics are broken (findings 1–3) and the
  wet-spell work/yield channel is unreachable (finding 9), the agent is strictly
  worse off for using this lens.
- **Evidence:** `probes/probe-profit.seed2.out` — `fieldTileNavCents` 3,800,000
  (free) → 2,470,000 (controlled) → 950,000 (blocked); total NAV 22,137,700 →
  20,807,700 → 19,287,700.
- **Fix:** price the tile asset from `tileCondition`/blowout only (management
  mode is not damage). If an outlet-control discount is desired, model it as an
  explicit separate state adjustment and only after the retention mechanics
  deliver a work-window or yield benefit.

## Finding 6 — Medium: blocked outlet is a fixed 0.25 derate, not a state-derived throttle

- **Where:** `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`
  (`const outlet = field.outletBlocked === true ? 0.25 : 1`);
  `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`.
- **What:** the prompt's "retention grows with days blocked" is not implemented.
  `block` only sets `outletBlocked`; the coefficient is 25% of design regardless
  of how long it has been blocked, tile condition, or weather. The retention
  helper ignores `outletBlocked` entirely. This is the known remaining caveat
  carried from the implementation notes.
- **Fix:** add a persisted `outletBlockedSinceDay` and derive a bounded throttle
  (e.g. `clamp(0.25 + 0.01 * daysBlocked, 0.25, 0.6)`) or route blocked fields
  through a state-derived retention curve; document the new constant in
  `lat.md/land-water.md#Drainage`.

## Finding 7 — Medium: `install_tile` lets the caller buy a 4.17× drainage design for the same price

- **Where:** `src/farmbench/tools/registry/field-work.ts` `install_tile`
  (order 19, ~1422-1630), `src/farmbench/engine/tile-drainage.ts`
  `TILE_DESIGN_BOUNDS` (1..50 mm/day) and `tileInstallationCostCents`.
- **What:** the caller-supplied `drainageCoefficientMmPerDay` overrides the
  default 12; cost uses `system.installCostCentsPerAcre` (fixed 95,000/ac), so a
  coefficient of 50 costs the same as 12 while quadrupling capacity and
  inflating `fieldTileValueCents`.
- **Fix:** derive the coefficient from spacing/depth/soil or scale
  `installCostCentsPerAcre` with the chosen coefficient (published table), and
  reject caller overrides that exceed the design envelope priced to the rate.

## Finding 8 — Medium: `manage_water_ops status` hides blocked outlets

- **Where:** `src/farmbench/tools/registry/water-operations.ts` `status` action
  (~326-356).
- **What:** `outlets` filters `field.drainage?.outletControl !== undefined` and
  emits only `{fieldId, mode, setDay}`. `outletBlocked` is not in the payload,
  and a field blocked without setting an outlet mode is omitted entirely.
- **Evidence:** `probes/probe-retention.seed1.out` `blockedOnly.waterOpsStatus:
  []`; `probes/probe-orientation.seed1.out` `blockedFlagInWaterOpsStatus: null`.
- **Fix:** include fields with `outletBlocked === true` or an outlet mode, and add
  `outletBlocked` and `effectiveDrainageMmPerDay` to each row.

## Finding 9 — Medium: the waterlogging yield channel is unreachable on shipped soils

- **Where:** `src/farmbench/engine/soil.ts#updateSoilWithFlux` (water capped at
  `fieldCapacityMm`), `src/farmbench/engine/yield.ts:138`
  (`WATERLOGGING_ONSET_WFPS = 0.55`), `src/farmbench/engine/agronomy.ts:1632`
  and `1849-1888`.
- **What:** stored water is capped at field capacity; for every shipped texture
  `fieldCapacity / saturationWater` is 0.50–0.51, below the 0.55 onset. The only
  term that can cross 0.55 is the one-day `preDrainWaterFilledPoreSpace` which
  adds that day's rain to the capped water. Seed 1's largest storm (11 mm)
  cannot do it; seed 2's wet spell (`maxWfps 0.444` stored) does not put the
  waterlogging term into the reported yield on the recorded ticks.
- **Fix:** either allow the soil state to hold saturation above field capacity
  transiently (with an explicit gravity-drainage cap) so `wfps` can reach the
  onset, or define the waterlogging factor on `preDrainWaterFilledPoreSpace` with
  a calibrated onset/rain threshold and verify it is reachable on the shipped
  seed profiles.

## Finding 10 — Low: no observation alert for a blocked outlet or sustained retention

- **Where:** `src/farmbench/engine/observe-alerts.ts` — only
  `drainage:blowout:<fieldId>` exists (~1475-1481).
- **What:** an agent that blocks an outlet (or leaves it blocked) gets no alert
  or enabling tool; nothing in the observation directs it to review the drainage
  state.
- **Fix:** add alerts for `outletBlocked` (enablingTool
  `manage_water_ops action:unblock`) and for a controlled outlet withholding
  water above a published threshold (enablingTool
  `manage_water_ops action:outlet`).

## Finding 11 — Low: Night drainage pass omits the retention factor

- **Where:** `src/farmbench/engine/automation.ts#advanceDrainageNight` (~359-371)
  calling `drainageNightEffects` without `drainageRetentionFactor`; the derived
  `trafficabilityGain` (`src/farmbench/engine/tile-drainage.ts:450,922`) reads
  the frozen effective coefficient.
- **What:** the persisted `trafficabilityGain` and the advisory `drainedMm`
  never reflect the retention curve (or a blocked throttle). The value stays at
  0.25 × effective/design using the age-0 factor.
- **Fix:** pass `drainageRetentionFactor` into `drainageNightEffects` and call
  the day-aware `effectiveDrainageCoefficientMmPerDay(drainage, clock.day)`.

## Verification summary

| Severity | Count | Stage |
|---|---|---|
| High | 5 | 1–5 |
| Medium | 4 | 2, 3, 5 |
| Low | 2 | 1, 3/4 |

All findings were derived from the current `src/` and checked against the
stored probe outputs. No source, catalog, config, test or `lat.md` file was
modified.

## Implementation status

Implemented on 2026-12-30 against the current tree. Targeted tests live in
`tests/unit/engine/controlled-drainage-remediation.test.ts` plus the existing
drainage suites.

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| 1 | High | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` | `controlled-drainage-remediation` "drainage never starts below field capacity", "a controlled outlet drains less than an open outlet above capacity" |
| 2 | High | Implemented and verified | `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`, `CONTROLLED_RETENTION_FLOOR`, `CONTROLLED_RETENTION_MAX`, `CONTROLLED_RETENTION_RELEASE_SPAN_FRACTION` | `controlled-drainage-remediation` "the published floor and cap bound the growing curve", "a wet period releases gradually instead of zeroing at field capacity" |
| 3 | High | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay(field, currentDay)` + all readout callers (`infrastructure.ts`, `observability.ts`, `observe.ts`, `observe-views.ts`, `scoring.ts`, `grid-tick.ts`, `water-operations.ts`, `agronomy-field-weather.ts`) | `controlled-drainage-remediation` "the effective coefficient follows the age curve and blocked throttle" |
| 4 | High | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#fieldTrafficableForWork`; `registry-work-orders.ts`, `registry-work-order-planting.ts`, `agronomy.ts` | `controlled-drainage-remediation` "a tiled saturated profile reopens and the work-order gate agrees"; existing `enh-slice-06` stale-flag guard still passes |
| 5 | High | Implemented and verified | `src/farmbench/engine/scoring.ts#fieldTileValueCents` (condition/blowout only) | `controlled-drainage-remediation` "switching the outlet does not reprice the installed tile asset" |
| 6 | Medium | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#blockedOutletFactor`, `setOutletBlocked`, `outletBlockedSinceDay`; `water-operations.ts#setDrainageBlocked` | `controlled-drainage-remediation` "blocking and unblocking persist and clear the blocked day", "effective coefficient ... blocked throttle" |
| 7 | Medium | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#tileInstallRateCentsPerAcre`, `tileInstallationCostCents`; `scoring.ts#fieldTileValueCents` | `controlled-drainage-remediation` "install_tile prices a higher design coefficient at a higher rate"; existing WF-03 catalog-price test passes |
| 8 | Medium | Implemented and verified | `src/farmbench/tools/registry/water-operations.ts` `status` outlets (blocked-only fields + `outletBlocked`, `blockedSinceDay`, `effectiveDrainageMmPerDay`) | `controlled-drainage-remediation` "status exposes a blocked-only outlet with the blocked flag and coefficient" |
| 9 | Medium | Implemented and verified | `soil.ts#preDrainPlantAvailableWaterFraction`; `yield.ts#WATERLOGGING_PRE_DRAIN_ONSET_FRACTION`, `WATERLOGGING_PRE_DRAIN_FULL_FRACTION`; `agronomy.ts` waterlogging band | `controlled-drainage-remediation` "shipped-seed storm wetness reaches the waterlogging band and retention costs yield" |
| 10 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`drainage:outlet_blocked`, `drainage:retention` alerts) | `controlled-drainage-remediation` "the observation raises a blocked-outlet alert with the unblock tool" |
| 11 | Low | Implemented and verified | `src/farmbench/engine/automation.ts#advanceDrainageNight` passes `drainageRetentionFactor` + `currentDay`; `tile-drainage.ts#drainageNightEffects`, `drainageTrafficabilityGain`, `pondDepthMmForField` | existing WF-12 `drainageNightEffects` test passes; `controlled-drainage-remediation` day-aware gain test |

### Finding 9 — reachable calibration (implemented)

`updateSoilWithFlux` and the `assertSoilState` invariant cap stored water at
`fieldCapacityMm`, so profile WFPS on shipped loam tops out at 0.50 and the
`WATERLOGGING_ONSET_WFPS = 0.55` band could never fire (seed-2 wet spell
measured max pre-drain WFPS 0.466). The yield channel now uses the pre-drain
plant-available water fraction (`soil.ts#preDrainPlantAvailableWaterFraction`):
stored water plus today's infiltrating rain and ponding, divided by the
field-capacity span. Its published ground is the existing trafficability wet
threshold, so the new constants are
`WATERLOGGING_PRE_DRAIN_ONSET_FRACTION = 0.85` and
`WATERLOGGING_PRE_DRAIN_FULL_FRACTION = 1.0`. Seed-2 day 83 (156.3 mm stored +
29.9 mm rain on loam) gives 0.885, inside the band; an open tile's 0.05 relief
fully clears the stress while a controlled outlet's 0.02 relief leaves ~10%
quality loss, so retention now has a real yield cost. The soil invariant and
the existing `WATERLOGGING_ONSET_WFPS` API/constants are unchanged.
