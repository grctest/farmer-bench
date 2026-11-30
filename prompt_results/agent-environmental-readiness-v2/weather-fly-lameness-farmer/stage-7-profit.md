# Stage 7 — Profit

Purpose: check a fixed-seed year rewards shearing/hygiene. **Verdict: consequential with caveats**

## Design intent

Counterfactual lens present `[committed-artifact]`; `lat.md/livestock-systems.md#Welfare and husbandry`:37.

## Source verification

- `lifecycle-drivers-environmental.ts:841` lens `weather-fly-lameness-farmer` `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.

## What works

Health and condition penalties change realized herd value.

## What is broken or missing for an AI agent

F1 makes a plausible mitigation net-negative.

## How to fix

Close F1 first, then F2/F4.

## Evidence

`[source-verified]` + `[committed-artifact]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Husbandry is consequential, but F1 can invert the value of a footbath action. Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [High] `dip_footbath` still opts a herd into the full parasite programme and can increase penalties.
