# 03 — Development gate (does the requirement actually block jointing and heading?)

**Question.** Do `vernalizationProgress` and `vernalizationSatisfied` actually
block jointing and heading rather than only annotating the stand?

**Evidence class:** `runtime-probed` (engine walk + pure gates), `source-verified`,
`doc-verified`.

## The gate is live

- `stageForStandGdd(stand, gdd, target, required=600)` clamps a vernalizing stand
  back to `vegetative` whenever GDD would otherwise label it `flowering`,
  `grain_fill` or `mature` and `vernalizationSatisfied(vernalizationHours, 600)`
  is false
  ([phenology.ts](/workspace/farmer-bench/src/farmbench/engine/phenology.ts:654)).
  `stageForStandGdd` is called on every tick from `advanceCropStandTick`
  ([phenology.ts](/workspace/farmer-bench/src/farmbench/engine/phenology.ts:812))
  and from the zoned path ([crop-zones.ts](/workspace/farmer-bench/src/farmbench/engine/crop-zones.ts:708)).
- `stageHoldForStand` publishes the hold (`reason: 'vernalization_chilling_short'`,
  `wouldBeStage`, `requiredChillingHours`, `chillingHours`)
  ([phenology.ts](/workspace/farmer-bench/src/farmbench/engine/phenology.ts:694)).
- The numeric gate is independent of the stage gate: `effectiveGddForDay`
  multiplies thermal GDD by `vernalizationProgress`. At 300 h of 600, a 10 GDD
  day accrues 5; at 600 h it accrues 10.
- Harvest gates require the stage to be `mature` (not merely 95 % GDD):
  `isZoneMature` for zoned stands
  ([crop-zones.ts](/workspace/farmer-bench/src/farmbench/engine/crop-zones.ts:945))
  and `stand.stage === 'mature'` for the whole-field book
  ([registry-work-order-harvest.ts](/workspace/farmer-bench/src/farmbench/tools/registry-work-order-harvest.ts:246)).

## Probe results (seed 1)

Pure gate (`probe-03-development-gate.seed1.ts`):

| State | Result |
|---|---|
| 599 h, GDD 960/1000 | `stageForStandGdd` → `vegetative` |
| 600 h, GDD 960/1000 | `stageForStandGdd` → `mature` |
| day-neutral stand (not vernalizing) | `mature` |
| 300 h, GDD 960/1000 | `stageHoldForStand` → `{reason: 'vernalization_chilling_short', wouldBeStage: 'mature', requiredChillingHours: 600, chillingHours: 300}` |

Zoned engine walk (`advanceAllZones` on winter wheat):

- 100 warm nights at 10 °C soil → 360 h; `stage: 'vegetative'`,
  `gddAccrued: 339`, `isZoneMature: false`, `isZoneHarvestReady: false`, and
  `harvestZone` throws `ZONE_NOT_MATURE: zone Z-01 stage vegetative gdd 339/1650`.
- 10 cold nights at −2 °C soil → 600 h; then 83 warm days to maturity →
  `stage: 'mature'`, `gddAccrued: 1578`, `isZoneMature: true`,
  `harvestZone` mints a winter-wheat lot of **2 672 bu** (value 1 603 200 c).
- An un-vernalized stand at 96 % of target GDD (`gddAccrued: 1584/1650`, 100 h
  chill) is still **not** harvest-ready; `harvestZone` throws `ZONE_NOT_MATURE`.
  The 95 % fallback no longer bypasses the chill requirement.

So the requirement does gate stage advance, yield formation through GDD scaling,
and harvest eligibility — not just annotation.

## What is broken or missing for an agent

- **F-01 (High, repeated):** the `stageHold` and the satisfied flag are only
  published for a whole-field `cropStand`; on the shipped zoned run the agent
  sees only `stage: 'vegetative'` with no explanation that chilling is holding it
  (see 01-orientation).
- **F-02 (High):** the gate is effectively unreachable inside a 365-day scored
  year: a legal Oct sowing cannot accrue the 1 650 GDD to reach the flowering
  threshold before the year ends, so the hold almost never visibly fires, and the
  year-offset harvest is refused (`OUTSIDE_HARVEST_WINDOW`, see 04). The mechanic
  is real but the loop that would demonstrate it is out of horizon.
- **F-08 (Low):** `observe-views.ts` writes
  `vernalizationFraction: vernalizationFraction(stand.vernalizationHours ?? 0, 600)`
  unconditionally for every crop stand
  ([observe-views.ts](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:5045)),
  so a corn/soybean field reports `vernalizationFraction: 0` even though it has no
  chilling requirement. Only `vernalizationReadout` is correctly gated on the
  wheat crop id.

## Fix

- Surface `stageHold` and `vernalizationSatisfied` per zone (F-01).
- Gate `vernalizationFraction` on `stand.vernalizationIncluded === true` (F-08).
- If a 365-day winter-wheat loop is intended, provide a same-year maturity path
  or accept the 730-day horizon (`season --days 730`) and document it on the
  zoned field read (F-02).

## Evidence

- Probe: [`probes/probe-03-development-gate.seed1.ts`](probes/probe-03-development-gate.seed1.ts)
  → [`probes/probe-03-development-gate.seed1.out`](probes/probe-03-development-gate.seed1.out).
- Source: `phenology.ts#stageForStandGdd`, `#stageHoldForStand`,
  `#vernalizationProgress`, `#vernalizationSatisfied`, `#effectiveGddForDay`;
  `crop-zones.ts#advanceZoneTick`, `#isZoneMature`;
  `registry-work-order-harvest.ts#createHarvestWorkOrder`.
- Docs: `lat.md/crops.md#Crop development`.
