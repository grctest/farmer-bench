# Stage 5 — Rainfed-only isolation

With irrigation explicitly excluded, does the drought effect stand on its own
instead of being masked or rescued by a water tool?

## What is supposed to happen

The dryland persona does not irrigate, so the drought effect should be the only
water lever and no water tool should rescue the stand.

## What the code does

- `src/farmbench/engine/agronomy.ts` lines 1934-1938 set
  `irrigated = state.water?.irrigationEvents.some(event => event.fieldId === field.id && event.yearIndex === current)`.
- `etWaterQualityFactor` (lines 166-181) then chooses
  `counterfactual.irrigatedFactor` when true, else `rainfedFactor`.
- `etWaterQualityCounterfactual` (lines 202-245) computes the irrigated factor
  with `etPotentialMm * 0.85` — a *smaller* potential ET, not added water.

## What works

- In a run with no irrigation events, the rainfed branch is used and the drought
  effect stands alone.
- The Ky diagnostic is exposed for both branches.

## Gaps for an AI agent

- **The `irrigated` flag is inert as water.** It never adds water to the soil
  pool; it only discounts potential ET by 15% to mimic irrigation. An agent that
  believes it irrigated is really just getting a slightly smaller deficit, with
  no water-rights or acreage check (finding W-01).
- Because the flag is derived from *any* irrigation event in the year, a single
  early event flips the whole season's counterfactual, not the days actually
  irrigated.
- Nothing in the engine enforces "rainfed only"; isolation is an agent choice,
  so a run that accidentally records an irrigation event is silently rescued
  (finding W-05).

## Fix direction

- Either apply irrigation as real water in `updateSoilWithFlux` or remove the
  irrigated branch from the yield factor.
- If isolation matters for the lens, add a run config flag that forbids
  irrigation events and asserts none exist.
