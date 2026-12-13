# Verification - sorghum

Runtime behavior is **not re-probed**. No dispatcher probe, test, lint,
typecheck, `lat check`, full check chain or live provider was run. All checks
are source-derived or committed-artifact.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Catalog identity | `catalog/data/crops/sorghum.json` | GDD 10/38/1300; plant May 15-Jul 5, opt May 25-Jun 20; harvest Sep 15-Oct 31; 110 bu/ac; 450 c/bu; 70,000 seeds/ac; 0.85 stand; N ref 100; stubble/storage flags |
| Explicit Ky entry | `yield.ts#WATER_STRESS_KY` :195-217 | `sorghum: { overall: 0.65 }`; corn overall 1.3 |
| Ky live call site | `waterStressCropIdFor` :222-246 -> `waterStressStageFor` :249-286 -> `kyForCropStage` :294 -> `etDeficitYieldFactor` :308, called by `agronomy.ts#etWaterQualityCounterfactual` :215-252 | Explicit 0.65 reaches the ET-deficit yield factor; stage always `overall` |
| Drought-hedge comparison | Same deficit with Ky 0.65 vs 1.3 | Sorghum loss is about half corn's for the same relative ET deficit (source arithmetic) |
| Own grain-handling profile | `grainHandlingCropIdFor` :419-421; `grain-handling.json` sorghum :116-136 | Sorghum resolves to itself (only corn_early aliases), 56 lb/bu, safe 13-13.5, severe 18 |
| Market identity | `markets.ts#marketCrop` :780-784 | Sorghum is not aliased to corn |
| Reference price split | `markets.ts` :371-375 vs catalog | Market 500 vs catalog 450 (SO-M2) |
| Planting tiers | `CALIBRATED_PLANTING_WINDOWS.sorghum` | Optimum Jan 145-171, -0.6%/day after 172, 12 C soil gate |
| Final planting | `NON_RMA_FINAL_PLANTING_DAYS.sorghum = 170` | Jun 19; past it fitness x0.7 |
| Frost tail | `crop-kill-gates.ts#hardinessThresholdC` | Sorghum default 0 C, tender slope; late plant into October frost can fail the stand |
| Harvest window gate | `registry-work-order-harvest.ts` :324-360 | Not enforced for sorghum (SO-M1) |
| Unharvested markers | `field-history.ts` :710-714 | No sorghum entry; planting-row writer uncalled (SO-H1) |
| Header scope | `catalog/data/equipment.json` :828 | Corn header covers sorghum; no price/profile alias |
| Elevator shrink | `grain-handling.json`; `elevatorScaleShrink` | Null band -> zero shrink, drying fee charged (SO-L1) |
| Heat dome arming | `events.ts` :536, :795-797; `agronomy.ts` :1599 | Five required hot days before dome loss; prior NEW-01 resolved |

## Replay and year-boundary assertions (source-derived)

- Harvest completion requires the matching mature stand; the stand is cleared in the same transition, so a replay throws instead of posting twice.
- Combine loss is marker-guarded; lot ids derive from the order id; the ledger is append-only; NAV is recomputed from settled state.
- The four-season history ring and soil/lot state survive `advancePhase` rollover with no reset code found.
- An unharvested sorghum stand mints no lot and no credit, but also earns no carryover penalty (SO-H1).

## Authorized probe evidence

None. No operator authorization was given for a fixed-seed dispatcher probe.

## Explicit non-re-probed statements

- Dispatcher success for plant/harvest/store/sell is not re-probed.
- The Ky drought comparison is source arithmetic, not an executed ET trajectory.
- Two-season termination, NAV continuity and snapshot reload are source-derived, not executed.
- `realism_v1` hot/dry-site and frost-tail seams were read, not run.
