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
