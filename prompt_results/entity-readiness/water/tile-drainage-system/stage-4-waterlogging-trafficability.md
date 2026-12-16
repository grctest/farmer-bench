# Stage 4 — Waterlogging and trafficability (tile drainage)

Verdict: **Fully functional** [source-verified].

- `drainedWaterloggingFactor` (onset WFPS 0.55, full 0.8) and `drainageTrafficabilityGain` (cap 0.25) change persisted soil water and trafficability; an undrained field stays waterlogged.
- Trace: `tile-drainage.ts`, `soil.ts`.
