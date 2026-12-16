# Stage 3 — Compaction debit

Question: do `compactionUplift` and the implement's stamped weight add persistent compaction on the wet pass, rather than a notice that expires?

## What works

- **source-verified** `src/farmbench/engine/crop-operations.ts#compactionAfterPass` computes live WFPS via `dynamicWaterFilledPoreSpace`, adds a flat `+0.15` wet base when WFPS > 0.85, and calls `compactionUplift({implementWeightKg, tyrePressureKpa, trafficLaneId, saturation, waterFilledPoreSpace})`.
- **source-verified** `compactionUplift` is bounded: weight capped at 20 t and scaled to 0.12 (wet) / 0.04 (dry), tyre pressure over 80 kPa adds up to 0.08 (wet) / 0.02, a wet base of 0.02 applies, a confined traffic lane halves the total, and the result is clamped to 0.25.
- **source-verified** the completed field operation writes the result into `field.compaction` (persisted), and the grid kernel applies `infiltration *= 1 − 0.5 × compaction01`, so the value is not a transient notice.

## Gaps

- The wet cutoff is a cliff: WFPS 0.84 pays no wet base and roughly a third of the wet weight term; 0.86 pays both. There is no continuous wetness response.
- Compaction is monotonically added at completion; a pass that starts dry and ends wet is charged on the completion-day soil, and one that starts wet and ends dry escapes.
- The uplift is written once per order and not per zone, so a partial wet pass charges the whole field.

## Fix

- Make the wet terms continuous in WFPS (e.g. smoothstep from 0.7 to 0.9) and apply per zone/acres actually worked.
