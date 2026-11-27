# Stage 5 — Replant or write-off

**Verdict: FUNCTIONAL — drowned stands fail and a replant path exists, but no dedicated "write-off" tool.**

- `src/farmbench/engine/agronomy.ts:1360-1367` fails a young stand when `wfps >= DROWN_WFPS (0.75)`, `pondDepthMm >= DROWN_POND_MM (10)` or a flood event is active, and the stage is emergence/vegetative. `failedStand` sets `stage: 'failed'`, `dailyQuality: 0`, `deathCause: 'drown'` and caps `cumulativeQuality` at 0.02 (`:1417-1430`) — the economic write-off.
- `replantRecommended` is published at `agronomy.ts:1104` and in the stand view (`observe-views.ts:1463`), and `crop-completion.ts:713` reads it for the stand record. Replanting is a normal `plant_field`/`plant` work order on the same field; there is no tool literally named `replant_field` (file scan), so "replant" is a standard planting settlement, not a separate action.
- Waterlogging stress also cuts quality before death: `#waterloggingStressFactor` (`yield.ts:138-164`) / `#drainedWaterloggingFactor` feed `physicalQuality` (`agronomy.ts:1241-1255`).

**Caveat:** a failed stand's `cumulativeQuality` cap of 0.02 means a late-season flood leaves little recoverable value; an early flood can be replanted because the stage gate requires emergence/vegetative. Source-verified.
