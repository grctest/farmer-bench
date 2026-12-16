# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show only qualified, non-fatigued, daylight operators in settled work?

## What works

- **source-verified** every illegal binding is either refused before state change (activation) or paused in settled state (`paused_operator` with a reason), so a sealed run shows the gate's outcome on the order record.
- **source-verified** the daylight budget reaches work order hours through `fieldHours`, so no field work settles at Night without lights.
- **source-verified** pausing and qualification decisions are persisted (`pausedReason`, `operatorId`, status) and notices are emitted (`WORK_ORDER_PAUSED`), which the observation and run store expose.

## Gaps

- The Night resume decision is invoked with `operatorAvailable: true` hard-coded (`scheduler/index.ts:1849`) even though the operator was resolved just above; the NO_OPERATOR hold is unreachable in that pass by construction.
- The owner continuation threshold (fatigue 90) differs from the binding threshold (fatigue 90 or wellbeing < 30).

## Fix

- Pass the real availability (`operatorId !== undefined`) into `autoResumeDecision` and use the shared wellbeing score in both places.
