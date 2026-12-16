# Stage 7 — Per-cut cost and delivery commitments

**Verdict: partially functional.** Cut labour is charged once per cut and direct capacity/standing gate sales, but cost is acre-based and no crew duty guards a delivery window.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Real labour charge per cut | pass | `postFlowerCutLabour` posts `labor`/`cash` per crop-year-cut key (`labor.ts:245-330`) | source-verified |
| Per-stem/per-bunch rate | fail | hours = acres × `FLOWER_CUT_HOURS_PER_ACRE` (`flowerCutHoursForAcres`, 193); bunch yield does not scale wages (SL-1) | source-verified |
| Wage scaling | odd | `flowerCutHoursValueFactor` (199) multiplies the wage by 0.5-1 as hours grow | source-verified |
| Hiring cost in per-cut math | pass | `hiringCostCents` disclosed at hire; no engine per-cut allocation | source-verified |
| Delivery window binds standing | pass | `directCapacityRemaining` (`direct-channels.ts:110`), `deliveryWindowStandingDelta` (194), miss markers (`delivery_miss:<channel>`) | source-verified |
| Crew-linked delivery duty | fail | `setStandingDuty` takes only `CareTask` (SL-2) | source-verified |
| Short-crew alert | pass | observation alerts for crew/pay/ramp (`crewPayRampProjection`, `observe-alerts.ts:4343`) | source-verified |

## Trace

- Engine: `postFlowerCutLabour` (`labor.ts:245`), `flowerCutHoursForAcres` (193), `flowerCutHoursValueFactor` (199), `directCapacityRemaining` (`direct-channels.ts:110`), `deliveryWindowStandingDelta` (194), `buyerStandingBlock`, `settledLotPriceCents`, `domainObservationAlerts` (`observe-alerts.ts`).
- Persisted state: cut labour postings, delivery items and miss markers, standing, florist demand.

## Notes

- SL-1: a premium-yield cut (more bunches from the same acres) is not paid more, so the crew's productivity is invisible in cost per bunch; the denominator is acres.
- SL-2: a delivery miss lowers standing and is observable, but the crew cannot be assigned a delivery duty; there is no crew-linked gate.
