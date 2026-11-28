# Stage — Field condition and trafficability (river_bottom_80 (River bottom 80))

Best dry/trafficable; worst waterlogged above `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`. `isTrafficable`/`soilTrafficabilityReason`, `waterStress` (soil.ts path), `updateSoilWithFlux`, `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa` and frost/hail microclimate are read before work and published in `get_field_status`.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Trafficability | soil.ts#isTrafficable, #soilTrafficabilityReason | source-verified | present |
| Water stress | soil.ts#updateSoilWithFlux; water stress path | source-verified | present |
| Erosion/runoff | erosionLossKgHaPerYear; phosphorusPotassiumRunoffKgHa | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_field_status`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Reads soil water before work.
- **Engine mutation:** Work orders gated on trafficability.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Trafficability disclosed.
- **Ledger/NAV:** n/a

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
