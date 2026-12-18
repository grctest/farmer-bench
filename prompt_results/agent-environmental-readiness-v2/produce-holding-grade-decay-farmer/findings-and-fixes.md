# Findings and fixes — produce holding grade decay

**Verdict: READY-WITH-GAPS.** The holding mechanic is live end to end (catalog profile → Night
decay-to-lot → grade/value settlement → NAV) for the crop that publishes a produce profile. The two
remaining high-priority caveats called out in the prompt note are confirmed: **no projected produce
grade in the storage read slice** and **no paired fixed-seed clamp lens**. Holding conditions are
agent-reported, so live weather and cooler setpoints still never reach the lot automatically.

All findings below are **source-verified** in this checkout. No tests, dispatcher probe or live
model were run; runtime behaviour was **not re-probed**.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| M1 | Medium | Storage read slice has no projected produce grade / next-night loss / clamp basis |
| M2 | Medium | No paired fixed-seed `produce_clamped` / `produce_unclamped` counterfactual lens |
| M3 | Medium | Holding temperature/RH is agent-reported; weather and cooler setpoints never reach the lot |
| L1 | Low | Produce decay reduces value only, never quantity |
| L2 | Low | `hold_produce` projection ignores bruise/chilling floor and can disagree with Night |
| L3 | Low | Clamp authorities split: root multiplier vs produce temp/RH bands |
| L4 | Low | Graded post-harvest lots sever the holding-decay path (two clocks) |
| L5 | Low | Missing produce profile means silent immunity |

---

## M1 [Medium] Storage read slice has no projected produce grade or next-night loss

- **Where:** `src/farmbench/tools/registry/observability.ts#getStorageStatus` (`:234-398`) publishes
  only `lots` (grain risk), `rootLots` and `flowerLots` (`:370-395`); there is no `produceLots`
  slice. `src/farmbench/engine/observe-views-slices.ts#grainStorageView` (`:99`, produce rows
  `:167-246`) publishes **current** `grade`, `storageLossPct`, `holdingTempC`, `holdingRhPct`,
  `elapsedHoldingDays`, `holdingWindowDays` and `holdingWindowExceeded` — but no projection and no
  clamp/temperature source for produce (clampCondition is gated to root lots at `:210-222`).
- **Why:** an agent deciding whether to sell or hold cannot see the grade/loss it is about to take.
  `hold_produce` (`src/farmbench/tools/registry/storage.ts:3216-3217`) returns `projectedLossPct`
  and `projectedGrade` only inside a **state-mutating** action result computed from freshly supplied
  readings, not as a read-only pre-sale view. Produce lots also fall through the generic grain
  readout (`observability.ts:277-302`, `src/farmbench/engine/drying.ts#preSaleStorageRiskView`),
  giving grain-style wet-holding/mycotoxin fields for a fruit-water lot.
- **Fix:** add a read-only `produceLots` row in `getStorageStatus` / `grainStorageView` publishing
  `projectedGrade`, `nextNightLossPct`, the catalog safe temp/RH band and the clamp/temperature
  source; exclude `handlingClass === 'produce'` from the generic `grainLots` map. Introduce one
  `src/farmbench/engine/crop-quality.ts#projectProduceHolding(lot, clock, readings)` shared by the
  read tools and `hold_produce`.
- **Evidence:** source-verified + committed-artifact (prompt's remaining-caveat note).

## M2 [Medium] No paired fixed-seed `produce_clamped` / `produce_unclamped` lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (`:1613-1624`) builds the lens list from `COUNTERFACTUAL_SPECS` plus `FLOWER_SALES_LENSES`; a
  search of that file for `produce`, `clamp`, `holding` and `74-` yields no match.
- **Why:** Stage 5 asks for a fixed-seed clamp counterfactual, but no published lens compares a
  clamped versus unclamped produce lot on a shared seed, so the economic claim cannot be evidenced.
- **Fix:** add two lens specs (`produce_clamped`, `produce_unclamped`) using a harvested pumpkin
  lot, cool-band vs warm-band recorded conditions, a multi-week horizon and a NAV/sale-value metric;
  regenerate the committed reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (prompt note).

## M3 [Medium] Holding temperature/RH is agent-reported; weather and cooler setpoints never reach the lot

- **Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` stamps catalog-midpoint
  `holdingTempC`/`holdingRhPct` at harvest (`:1152-1156`);
  `src/farmbench/tools/registry/storage.ts#hold_produce` writes caller-supplied readings (`:3151-3197`),
  validating only physical ranges (`:3157-3173`). `advanceStoredCropQuality` receives
  `state.structures` on Night (`src/farmbench/engine/agronomy.ts:2196-2200`) but its produce branch
  (`:1410-1452`) never reads structures and never calls the weather resolver
  (`lat.md/weather.md#Daily weather`: `weather.ts#weatherForState` / `#dailyWeather`).
- **Why:** a warm spell or a serviceable cooler setpoint cannot change a held lot unless the agent
  re-calls `hold_produce`; an agent can also claim the ideal band with no cooler and avoid decay.
  Prior audit F2 remains open, though the new tool gives the agent a reporting path.
- **Fix:** each Night, derive the lot's `holdingTempC`/`holdingRhPct` from the linked structure
  setpoint when present, else from `weatherForState` mean temperature/RH when unstored, persist the
  basis, and treat caller readings as a disclosed override (`temperatureSource`/`humiditySource`).
- **Evidence:** source-verified.

## L1 [Low] Produce decay reduces value only, never quantity

- **Where:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` produce branch
  (`:1439-1451`) updates `valueCents`, `grade` and `storageQuality` but not `quantity`, unlike the
  forage/flower (`:1350-1363`, `:1400-1408`) and root/grain (`:1613-1627`) branches.
- **Why:** a fully rotted lot keeps its weight and can be sold cheaply rather than shrunk or
  disposed, weakening the physical-loss signal.
- **Fix:** apply a bounded quantity shrink at high cumulative loss (e.g. ≥ 0.25) and drop
  zero-quantity lots in the produce branch.
- **Evidence:** source-verified.

## L2 [Low] `hold_produce` projection ignores bruise/chilling floor and can disagree with Night

- **Where:** `src/farmbench/tools/registry/storage.ts#hold_produce` returns raw
  `produceHoldingLoss` values (`:3181-3217`); Night applies
  `max(outcome.lossPct, bruiseFloor, priorChilling)` (`crop-quality.ts:1427-1435`) but writes
  `grade` only from `outcome.grade` (`:1442`), so a bruise-driven loss ≥ 0.2 can be persisted with
  no `rotted` grade while the projection says one thing and the lot another.
- **Fix:** export a single projection helper in `crop-quality.ts` used by both callers, and derive
  the persisted grade from the effective (floor-inclusive) loss.
- **Evidence:** source-verified.

## L3 [Low] Clamp authorities split

- **Where:** root lots use `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`crop-quality.ts:269-276`, applied
  `:1482-1485`) plus `protect_clamp`/`store_root_crop`; produce lots use temp/RH bands only
  (`crop-quality.ts:798-847`, `:1410-1452`) and ignore `clampCondition` and structures entirely.
- **Why:** a produce lot stamped `clampCondition: 'protected'` gets no benefit unless cool readings
  were also supplied; two authorities model the same idea.
- **Fix:** let a produce lot linked to a serviceable cooler derive its conditions from that
  structure (ties to M3), and document both multipliers in the storage readout.
- **Evidence:** source-verified.

## L4 [Low] Graded post-harvest lots sever the holding-decay path (two clocks)

- **Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` (`:643-661`) copies
  `storageQuality` only for flower lots (`:652-654`); a graded produce lot therefore skips the
  Night produce branch (`crop-quality.ts:1365-1372`). It keeps a 7-day dated shelf life
  (`postharvest.ts:656-659`), a cash-neutral write-down (`postharvest.ts:739-794`) and an
  `EXPIRED_PRODUCT` sale gate (`src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate:481-494`).
- **Why:** the same physical produce has a 14-day holding-loss ladder before grading and a 7-day
  shelf-life ladder after it, with no grade decay on the second; "every outlet" does not share one
  decay clock.
- **Fix:** copy `storageQuality` (with `sourceLotId`) onto graded produce lots and recompute
  `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` from it at sale, or explicitly
  declare the shelf-life clock as the sole post-grading authority and publish both in
  `get_value_added_status`.
- **Evidence:** source-verified.

## L5 [Low] Missing produce profile means silent immunity

- **Where:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` returns the lot
  unchanged when `produceHoldingProfileForCrop` is undefined (`:1414`); `hold_produce` refuses with
  `NON_PRODUCE_CROP` (`storage.ts:3143-3149`). Only pumpkin publishes a `produce` row today
  (`src/farmbench/catalog/data/grain-handling.json:247-268`).
- **Why:** a future perishable without a catalog row never decays and cannot be held; there is no
  labelled fallback or alert.
- **Fix:** refuse at harvest to mint a produce-handled lot without a profile, or stamp a labelled
  fallback band and raise an alert (mirroring `UNPUBLISHED_HOLDING_WINDOW` for roots).
- **Evidence:** source-verified.

---

## Resolved since prior audit

The prior report in this folder was treated only as a historical lead. The following items it
flagged are **resolved in the current source** (source-verified here):

1. **Decay-to-lot write (was the suspected dead/advisory seam).** The produce branch of
   `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`:1410-1452`) writes
   `valueCents`, `grade`, `storageLossPct` and `chillingPct` back onto the persisted lot; it runs
   on Night via `src/farmbench/engine/agronomy.ts:2196-2200`. `produceHoldingLoss` is a live
   settlement contributor, not a notice-only helper.
2. **Catalog profile rather than caller label.**
   `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` (`:717-725`) reads
   `grain-handling.json` by `crop_id` + `handling_class === 'produce'`; both the Night pass
   (`:1411-1413`) and `hold_produce` (`storage.ts:3143`) derive the id from persisted lot state.
3. **Harvest overlay.** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` produce branch
   (`:1102-1159`) stamps grade ceilings, `storageLossPct: 0`, `storability: 1` and catalog-midpoint
   temp/RH; `src/farmbench/engine/crop-completion-harvest.ts:1456` now routes the harvest grade
   through the new `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` (`:2738-2752`).
4. **Cool-clamp effect.** `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (`:798-847`)
   prices chill/heat/dry/wet from recorded conditions, the new `hold_produce` tool records those
   conditions and returns `projectedGrade`/`projectedLossPct` (`storage.ts:3216-3217`), and
   `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`:269-276`) is applied to root lots. The mechanism works;
   the *physical* weather/structure coupling remains open as M3.
5. **Grade/price follow-through.** `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`
   (`:107-126`) caps graded lots from persisted loss/bruise/chill, `GRADE_DISCOUNTS` includes
   `immature`/`chilled`/`rotted` (`grade-discounts.ts:54-59`), and
   `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` plus
   `src/farmbench/engine/scoring.ts#computeNav` carry the decayed value to cash and NAV.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = prompt note / committed doc;
**runtime-probed** = none (no tests or dispatcher probe were run per operator constraint).
