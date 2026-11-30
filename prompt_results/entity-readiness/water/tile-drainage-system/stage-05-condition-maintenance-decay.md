# Stage 5 — Condition, maintenance and decay

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `get_drainage_status` publishes `tileConditionPct`, `waterwayConditionPct`, service factor |
| Reachable | PASS | Night seam runs for every field with `drainage` (`automation.ts:210-212`) |
| Executed | PASS | `drainageNightEffects:733-769` returns `decayed` with `trafficabilityGain` |
| Effective | PASS | `decayTileCondition:592-605` = 0.015/yr, floor 0.35; degraded grid drains less through effective coefficient |
| Observable/recoverable | PASS | `DRAINAGE_MAINTENANCE` notice with charged cents |
| Settled/durable | PASS | one ledger posting on `clock.day === 1` (`automation.ts:235-273`) |
| Repeatable | PASS | `lastTileInspectionDay`/`Year` fields exist on `FieldDrainage` |

`tileAnnualMaintenanceCents:651-655` = 250¢/acre for tiled fields; `waterwayAnnualMaintenanceCents:658-662` = 1,200¢/acre × waterway fraction. **Trace:** `runTick` night → `advanceDrainageNight` → `drainageNightEffects` → persist decayed drainage → `postLedgerEntry` + notice. **Evidence class:** `source-verified`. No runtime probe.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
