# Stage 9 — Drainage interaction

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay`, `manage_water_ops` block/unblock → `setDrainageOutlet` |
| Reachable | PASS | same field water pool is read by irrigation settlement and drainage flux |
| Executed | PASS | `setOutletBlocked` (`tile-drainage.ts:164`) via `water-operations.ts#setDrainageOutlet:541` |
| Effective | PASS | over-irrigation raises water; blockage/blowout throttles removal (`×0.25`/`×0.15`) — effects compound |
| Observable/recoverable | PASS | `get_drainage_status` publishes outlet/blowout state; unblock is reversible |
| Settled/durable | PASS | soil water persisted by one writer; drainage state persisted on field |
| Repeatable | PASS | pure helpers; deterministic |

Controlled outlet retention is shared via `controlledDrainageRetention` between the Night retention factor and blowout probability. **Trace:** `irrigate_field` settlement adds mm → `updateSoilWithFlux` → next quarter-day `tileDrainageForSoilWater` removes mm capped by the degraded coefficient. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
