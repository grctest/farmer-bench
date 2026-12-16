# Stage 5 — Condition, maintenance and decay (tile drainage)

Verdict: **Partially functional** [source-verified].

- `decayTileCondition` (0.015/yr, floor 0.35) lowers the effective coefficient; annual maintenance is 250¢/acre (tile) + 1,200¢/acre waterway, computed by the pure Night seam and persisted by `automation.ts#advanceDrainageNight`.
- **TD-03 (Low)**: `lastTileInspectionDay`/`lastTileInspectionYear` are written but have no reader or inspection action.
- **TD-04 (Medium)**: annual maintenance posts with no cash guard, so it can drive cash negative and trigger a silent operating-line sweep.
- Trace: `tile-drainage.ts:662-690`, `drainageNightEffects`.
