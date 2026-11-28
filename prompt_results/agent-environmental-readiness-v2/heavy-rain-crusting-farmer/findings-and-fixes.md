# Findings and fixes — heavy-rain crusting farmer (current source)

Severity-ranked; every fix is a prose proposal, none applied. **[SRC]** source-verified, **[RT]** runtime-probed, **[ART]** committed-artifact. Scope excludes fertility, irrigation, pest, marketing and succession except where crust/replant changes them.

## Previously reported — now resolved
### RESOLVED (was F1, High): field-level `plant` blocked the crust-thinned stand
`src/farmbench/tools/registry-work-order-planting.ts:596-604` now treats `field.cropStand?.replantRecommended === true` as replantable in addition to `stage === 'failed'`, keeps `REPLANT_REQUIRED` economics (`:606+`), and feeds `replant: true` (`:1060`). The zone path no longer carries a separate unguarded precondition. [SRC]. No fix remains.

### RESOLVED (was F2, High): `get_replant_advice` used the wrong calendar basis
`src/farmbench/tools/registry/observability.ts:2479-2483` now calls `janDayOfYearFromRunDay(plantingDay)` before `replantTriggered`, matching `crop-zones.ts#cropWeatherStress`; `core/calendar.ts#janDayOfYearFromRunDay` owns the conversion. [SRC]. No fix remains.

## Current findings

### F1 — Medium **[SRC]** Morning rain accumulators lag one phase
**Location**: `src/farmbench/engine/agronomy.ts:1060-1062` spreads `nextFieldRainAccumulator` only when `completedClock.phase === 'night'`; `tools/registry/observability.ts:2487` reads `field.rainMmLast48h` in `get_replant_advice`. `cropWeatherStress` adds `dayRainMm` itself (`crop-zones.ts:1432-1438`), but the tool's `crustLoss` input is stale in the morning.
**Fix**: publish a derived `crustRain48hMm` from the same `cropWeatherStress` window on the observation, or advance accumulators every phase; keep all consumers on one derivation. Add a morning-phase test that compares the tool's loss to the engine's persisted `crustLossPct`.

### F2 — Low **[SRC]** Legacy crust helper hard-codes loam; fallback accumulator is ad-hoc
**Locations**: `engine/timing-curves.ts#crustingStandFactor:227-230`; `engine/crop-zones.ts:1435-1437`.
**Fix**: give `crustingStandFactor` an optional `soilTexture` parameter (default `'loam'`) and route the `field.rainMmLast24h`-absent fallback through `weather.ts#nextFieldRainAccumulator`. No common post-night settlement change.

### F3 — Low **[SRC]** Rolling-recovery ratio can exceed prior emerged plants near 100% loss
**Location**: `src/farmbench/engine/crop-operations.ts:1688-1696` divides by `Math.max(0.01, 1 - oldLossPct / 100)` without an upper clamp on `recoveredEmerged`.
**Fix**: cap recovered emerged population at the stand target. Numerical edge case; no runtime failure observed.

### F4 — Info **[SRC]** What works (no fix)
Seeded crusting-intensity rain events, the calibrated loss curve consumed by the engine, alerts with `enablingTool: 'get_replant_advice'`, trafficability blocking field work (`soil.ts#isTrafficable:630`), emergence loss feeding yield via `crustEmergenceFactor`, both replant paths charging a second seed, and the corrected calendar basis in `get_replant_advice`. [SRC]

### F5 — Info **[RT][ART]** Audit limits
No live provider, no full profit delta, and no golden/reference regeneration. `reference:check` and golden `catalogHash` drift are committed-artifact drifts; `lat check` and `bench:tick` pass. No file outside this folder was written.
