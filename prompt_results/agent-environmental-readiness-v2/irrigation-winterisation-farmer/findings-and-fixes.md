# Findings and fixes - irrigation winterisation (fresh audit)

Source-first audit of current `src/`. Every finding is **source-verified**; runtime behavior was
**not re-probed** in this batch.

Severity counts: **Critical 0, High 1, Medium 4, Low 3.**

---

## IW-01 - One burst per field-year leaves the field immune after repair

- Severity: High
- Evidence class: source-verified
- Location: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (`NOTICE-BURST-PIPE-${field.id}-${yearIndex}` dedupe);
  `src/farmbench/engine/agronomy-charges.ts#burstIrrigationRepairOnceKey`
  (`settlement:burst-irrigation-repair:<fieldId>:<yearIndex>`);
  `src/farmbench/engine/water-rights.ts#clearBurstFromField`.
- Why: after the first freeze burst and repair, the notice already exists and the charge once-key
  is used, so no second burst can occur that crop year even if the field is never winterised.
  A repair therefore substitutes for winterisation for the rest of the year, undermining the
  whole deadline incentive.
- Exact fix: re-arm the hazard after a repair while the field is not winterised (key the hazard
  to burst events, not to the field-year), or make the once-key bind to the repair rather than
  the year. Keep the charge once per repair.
- Positive regression: a repaired field that stays unwinterised bursts again on the next freeze
  night and pays again (or the status makes clear it is still exposed).
- Negative regression: a repaired *and* winterised field pays nothing more; a replay never
  double-posts one repair.

## IW-02 - The winterisation fee posts before the work is done and is not once-keyed

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`
  (`postLedgerEntry` utilities/cash immediately after `createOperationWorkOrder`).
- Why: the fee is charged at order creation. If the activated order is later cancelled or never
  binds resources, the cash is gone with no stamp and no refund; a retry posts the fee again
  because the field is still not winterised.
- Exact fix: post the fee at completion (or escrow and refund on cancellation), keyed to
  `winterise:<fieldId>:<yearIndex>`; reject a second order while one is open.
- Positive regression: cancelling the order leaves cash and stamp unchanged; one completed
  winterisation posts exactly 6,000c.
- Negative regression: the direct no-machine close-out still completes and stamps in one call.

## IW-03 - `servicePivot` does not winterise despite the same 6,000c price

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/water-operations.ts#servicePivot`
  (`PIVOT_SERVICE_COST_CENTS = 6_000`); `src/farmbench/tools/registry/water-operations.ts`.
- Why: pivot service raises uniformity by 8 points for the same price as winterisation but does
  nothing for freeze protection. The tool now warns when overdue, but an agent comparing prices
  can still buy the wrong service and then burst.
- Exact fix: reprice pivot service away from the winterisation fee, or bundle a winterisation
  check into it; keep the overdue warning.
- Positive regression: paying for service cannot be mistaken for close-out, and the overdue warning still names `winterise_irrigation`.
- Negative regression: pivot uniformity gain is unchanged.

## IW-04 - The paired profit lens prices soil water/N, not winterisation

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/runner/lifecycle-drivers-environmental.ts`
  (`soilLens('irrigation-winterisation-farmer', 'soil.waterMm + N', ...)`).
- Why: the registered counterfactual exercises soil water and nitrogen, not "winterise vs
  neglect", so no evidence shows the close-out decision pays even though the static arithmetic
  does.
- Exact fix: add a paired driver/test on one seed (winterise at day 250 vs neglect) asserting the
  burst is posted in the neglect arm and terminal NAV/cash favour the winterising arm.
- Positive regression: the paired arm shows the expected cash/NAV gap.
- Negative regression: the existing soil lens is unchanged.

## IW-05 - Burst and winterisation costs are flat and uncalibrated

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/water-rights.ts#WINTERISATION_COST_CENTS` (6,000),
  `#BURST_PIPE_REPAIR_COST_CENTS` (65,000), `#burstPipeOutcome`.
- Why: both are provisional constants independent of acres, pivot/well/drip type or condition, so
  a 20-acre system and a 500-acre pivot have identical economics. The repair tool recomputes the
  constant rather than reading the field's system.
- Exact fix: derive both from system size/type (acres, design flow, components) with published
  bands, and pass the repair quote through the Night record.
- Positive regression: a larger system pays proportionally more and the tool quote matches the Night bill.
- Negative regression: the default system keeps today's numbers.

## IW-06 - The burst trigger is any sub-zero night, not a cold snap

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (`coldSnap: frost || localWeather.tMinC < 0`).
- Why: a light frost night is enough; no `cold_snap` event or hard-freeze threshold is consulted,
  so the bill can arrive on a marginal night while a severe cold snap with a winterised field
  costs nothing.
- Exact fix: use a hard-freeze threshold or the `cold_snap` event, and scale severity.
- Positive regression: only a real freeze bursts, and a severe freeze costs more.
- Negative regression: a winterised field never bursts in either case.

## IW-07 - The direct close-out path is labour-free while the work-order path is not

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`
  (no-machine path completes instantly; machine+operator path activates an order).
- Why: the same 6,000c job is either instant and free of resources or a scheduled operation with
  machine/operator hours, so the direct path dominates and the work-order path is only for
  players who volunteer.
- Exact fix: charge owner hours on the direct path or require the order, as with tile repair.
- Positive regression: one labour price for one job.
- Negative regression: an emergency close-out with no machine is still possible.

## IW-08 - The Night repair bill is not cash-gated

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`
  (`postOnceKeyedLedgerEntry` without a cash check).
- Why: the bill posts even when cash is short, so the farm can go negative and the
  `INSUFFICIENT_FUNDS` branch in `repair_burst_pipe` is normally unreachable (the marker is
  already set). It is a policy choice, but it is not documented and differs from tool-side
  refusals.
- Exact fix: either cash-gate with an uncovered-obligation record, or document that weather
  bills may overdraw; make the repair tool consistent.
- Positive regression: a cash-short farm sees a recorded obligation instead of a silent negative balance.
- Negative regression: a funded farm settles exactly as today.
