# Stage 5 - Rainfed-only isolation

Re-audit against the current tree. Evidence **source-verified**; no runtime
probe or season run was executed.

## What works (source-verified)

- The drought effect needs no irrigation action: a field with no irrigation
  events settles on the rainfed branch of
  `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`.
- Under the canonical zoned opening the drought effect is absent from the
  settling crop altogether (Critical, **C1**), so nothing "rescues" it - but
  that is isolation by omission, not by design.

## Gaps for an agent

- **The `irrigated` flag is sticky and over-credits.** It is derived as "any
  irrigation event this year for this field"
  (`src/farmbench/engine/agronomy.ts` ~1941-1945), so one pass makes every
  later day count as irrigated, and
  `#etWaterQualityCounterfactual` (~252-257) computes that branch with
  `etPotentialMm * 0.85`. Actual soil water already reflects the irrigation,
  so the 0.85 denominator is a second credit for the same water (High, **H1**).
- **A non-irrigation chore flips it.** `assign_task kind=water_round`
  (`src/farmbench/tools/registry/labor.ts` ~166-172) calls
  `src/farmbench/engine/water-operations.ts#recordWateringRound` (~192-231),
  which appends a zero-volume irrigation event - enough to set `irrigated` for
  the rest of the year with no water applied (High, same **H1**).
- The prompt note calls the flag "inert"; source shows it is live on any
  whole-field stand. The pinning test
  (`tests/unit/engine/v3-water-irrigation-fixes.test.ts` ~335-352) cannot
  detect the 0.85 effect because its ET values clamp both branches to 0.

## Fix

Derive `irrigated` per tick from water actually applied this tick, or drop the
0.85 potential adjustment and let `etActualMm` from real soil water carry
irrigation's benefit. Do not write an irrigation event for the water-round
chore.

## Verdict

**Not isolated.** A zero-volume chore can move the rainfed stand onto the
irrigated credit, while the default zoned crop never sees the drought channel
at all.
