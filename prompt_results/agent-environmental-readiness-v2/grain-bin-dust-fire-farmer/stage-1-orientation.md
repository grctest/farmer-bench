# Stage 1 — Orientation

Question: does the agent see bin moisture, temperature, dust-fire score and spoilage state?

## Design intent

`lat.md/crops.md` and `lat.md/environmental-systems.md` define grain storage safety state and the bin-entry hazards.

## What works (source-verified)

- `binSafetyStatus` (`bin-entry.ts:220-266`) publishes the bin dust-fire risk via `binDustFireRisk` (`:143`), grade and moisture; `observe-views.ts:1338` computes the risk index in the observation surface; `observe-alerts.ts:2280` maps `BIN_DUST_FIRE_LOSS` to the `get_bin_safety_status` enabling tool.
- Lot moisture and grade are persisted and read at sale (`drying.ts#effectiveGradeForLot`, `:803`).

## What is broken / missing for an AI agent

- Displayed temperature comes from caller arguments (`:222`) while a settled entry reads the persisted lot temperature (`:187`), so the score the agent sees can differ from the score actually charged (finding 3).

## How to fix

Resolve air conditions once from the persisted lot in both `binSafetyStatus` and `performBinEntry`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: binSafetyStatus (:220-266) publishes risk/grade/moisture, but the status/settled air split (Low) remains open.
