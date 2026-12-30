# Stage 4 — Waterlogging and trafficability

**Stage verdict: Fully functional (source-verified).**

## Trace

| Gate | Item | Evidence |
|---|---|---|
| Waterlogging | `drainedWaterloggingFactor(wfps, field, onset=0.55, full=0.8)` subtracts `0.05 × reliefShare` where `reliefShare = effective / design`; undrained returns the standard curve | `tile-drainage.ts:371-403` |
| Live caller | agronomy quality/yield path uses `drainedWaterloggingFactor(wfps, field.drainage, WATERLOGGING_ONSET_WFPS, WATERLOGGING_FULL_WFPS)` | `agronomy.ts:1853-1865` |
| Trafficability gain | `drainageTrafficabilityGain` = `min(0.25, 0.25 × effective/design)` rounded to 4 dp; 0 when untitled | `tile-drainage.ts:447-459` |
| Live caller | `tileReopensField` reads persisted `trafficabilityGain` (clamped 0..0.25) and compares against `min(effective, design × gain/0.25)`; used in the agronomy `trafficable` gate | `agronomy.ts:1491-1505`, `tile-drainage.ts:489-505` |
| Persistence | Night `drainageNightEffects` writes `decayed.trafficabilityGain` onto `field.drainage` | `automation.ts:394-400`, `tile-drainage.ts:941-943` |
| Ponding | `pondDepthMmForField(field, runoffMm, infiltrationCapacityMm)` uses the drainage gain to clear wet spots; written on `field.drainage.pondDepthMm` by the weather settlement | `tile-drainage.ts:353-365`, `agronomy-field-weather.ts:369-378` |
| Control | an untitled field gets `reliefShare = 0`, `gain = 0`, `tileReopensField = false`; `waterloggingStressFactor` still applies with the 0.55/0.8 band | `tile-drainage.ts:386-403, 447-459` |
| Invariant | `trafficabilityGain` ≤ 0.25 enforced at every phase boundary | `state/invariants-extra.ts:2598-2608` |

## Findings

- **F-02 (Medium)** — the persisted condition component of the relief share
  never falls over time (see stage 5).
