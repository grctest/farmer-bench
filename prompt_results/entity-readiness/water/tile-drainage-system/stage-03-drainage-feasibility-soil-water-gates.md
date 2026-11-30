# Stage 3 — Drainage feasibility and soil-water gates

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `tileDrainageForSoilWater` (`tile-drainage.ts:222`) via Night + settlement; `tileReopensField:380` |
| Reachable | PASS | called from `agronomy-field-weather.ts:260` and `agronomy.ts:936` |
| Executed | PASS | `dailyTileDrainageMm:199-214` caps by effective coefficient × hours/24 |
| Effective | PASS | soil write via `updateSoilWithFlux` (`agronomy-field-weather.ts:266-272`); trafficability reopen gate |
| Observable/recoverable | PASS | `RangeError` for negative water/hours and soil temperature <2 °C returns `false`, not corruption |
| Settled/durable | PASS | single writer documented at `:273-275`; Night `drainedMm` is advisory only |
| Repeatable | PASS | pure, deterministic |

`effectiveDrainageCoefficientMmPerDay:178-195` cuts the coefficient to ×0.15 on blowout and ×0.25 on a blocked outlet, and also applies condition, controlled-outlet retention and infrastructure-service derates. **Trace:** `runTick` → `agronomy-field-weather` quarter-day flux → soil water → `tileReopensField` → field work gate. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `water-rights.ts#checkIrrigationFeasibility / #pipeBurstIrrigationGate`, `community.ts#waterSetbackGate`. No dispatcher probe, live provider, `bun test` or full suite was run.
