# Stage 6 — Planting calendar: right, too early, too late

## Scope

Verify the May 15 – Jun 20 window, optimal May 25 – Jun 5, the 10 °C soil gate, the day-170
final planting day, the planting-date yield curve, and the replant path.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Planting slope: optimal day 150, early 0.003, late 0.007 | source-verified | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.dry_bean` |
| Planting-date yield factor live at completion | source-verified | `crop-completion.ts#calibratedPlantingYieldFactor` (applied at 853) |
| `plantingDateYieldFactor` helper exists (advisory/validity) | source-verified | `timing-curves.ts#plantingDateYieldFactor` |
| Soil-temperature gate 10 °C | source-verified | `timing-curves.ts#soilTemperatureGate`, `#calibratedPlantingSoilTempGate`; enforced in `crop-zones.ts:383` |
| Whole-field cold seedbed is a warning + germination factor, not a hard block | source-verified | `tools/registry-work-order-planting.ts` (`cold_seedbed`) |
| Final planting day 170 | source-verified | `timing-curves.ts#FINAL_PLANTING_DAYS.dry_bean` |
| Post-deadline coverage voids with 0.7 factor | source-verified | `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; applied in `crop-completion.ts:868` |
| Replant uses seed/labour/machine and a new stand | source-verified | `timing-curves.ts#replantTriggered`, `#replantEconomics`; `registry-work-order-planting.ts:909`; `crop-zones.ts:2045` |
| Dry beans have no RMA prevented-planting profile | source-verified | `calibrated-finance.ts#RMA_CROP_PROFILES` (no `dry_bean`); `FINAL_PLANTING_DAYS` sources from `NON_RMA_FINAL_PLANTING_DAYS` |

## Trace

- **Exposed / Reachable** — `plant_field`, `create_planting_work_order`; `get_crop_guide`
  publishes window and optimal dates.
- **Executed** — `applyPlantCompletion` applies `calibratedPlantingYieldFactor` and the
  coverage void factor; zoned planting enforces the soil-temp gate.
- **Effective** — too early: cold germination factor reduces stand; too late: yield slope
  and a voided coverage penalty (0.7×); after the day-170 deadline coverage is
  `void_uninsured`.
- **Observable** — `cold_seedbed` warnings and `replantEconomics` are returned to the
  agent.
- **Settled and durable** — replant work orders bind seed, labour and a machine and
  produce a new stand.
- **Caveat** — `dry_bean` has a published 170 final planting day but no RMA
  prevented-planting profile, so an insured prevented-planting payout is not available
  to this crop (see F-06).

## Verdict

**Fully functional** for planting dates and replant; **partial** for insured
prevented-planting coverage (F-06, Low). No runtime probe.

## Post-implementation addendum (2027-01-01)

F-06 is fixed: `RMA_CROP_PROFILES.dry_bean` now exists (final planting day 170,
prevented-planting factor 0.6), so the day-170 gate now settles through the live insurance
seam. Verdict: **Fully functional**. Evidence: `DB-18` in
`tests/unit/entity-readiness/crops-dry-bean.test.ts`.
