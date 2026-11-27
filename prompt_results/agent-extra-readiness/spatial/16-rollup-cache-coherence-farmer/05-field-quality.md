# Stage 5 — Field quality

**Verdict: PASS for the live settled aggregate; the cached field rollup helper is dead code.**

**Doc intent.** `lat.md/engine-support.md#Zones and spatial readers`: spatial health readers and zone/field quality connect realism data to reports; `lat.md/spatial-internals.md#Cell kernels`: Night close produces per-cell quality that rollups aggregate.

**Source-verified.** `closeNightChunks` (`src/farmbench/engine/spatial/grid-tick.ts:677-800`) reads each dirty cell's six accumulators and weights (`:750-760`), calls `closeDayCell` with `DEFAULT_SENSITIVITIES` (`:761-765`), zeroes the accumulators (`:766-775`), builds per-zone `qDay` arrays (`:779-787`), and calls `qDayRollup({cellsByZone, zoneAcres})` (`:788`). `qDayRollup` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1198-1225`) averages cells per zone and weights zone means by acres, defaulting empty inputs to 1. Its result becomes `closed.fieldQDay` / `closed.qDayByZone` (`:794-799`) and is written into `state.gridQuality` (`:871-877`). `cachedFieldRollup` (`parallel/rollup-cache.ts:163-180`) is the memoized acres-weighted variant but has **no live caller** outside tests (F-16-02).

**Runtime-probed.** `qDayRollup` field mean differed by `0.16666666666666663` when one of three cells changed from 1 to 0.5 — the aggregate is live with respect to cell values.

**Agent impact.** Field quality genuinely moves when cells change. The agent still cannot see the zone breakdown in `get_field_status` (F-16-01), and the cached rollup path is not what computes NAV.

**Fix.** Either use `cachedFieldRollup` for the read model or document it as bench-only; add `qDayByZone` to the field-status tool.
