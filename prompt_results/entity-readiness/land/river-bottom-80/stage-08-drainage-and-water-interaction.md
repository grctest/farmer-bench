# Stage — Drainage and water interaction (river_bottom_80 (River bottom 80))

`installTile`/`DEFAULT_TILE_SYSTEM` (15 m, 1.1 m, 12 mm/day, 95,000¢/acre), `tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8), `drainageTrafficabilityGain` (cap 0.25), `tileBlowoutProbability`, `applyTileBlowout`/`repairTileBlowout` (8% of install) and `drainageNightEffects` change persisted water state; blowouts are visible and repairable.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Tile system | tile-drainage.ts#DEFAULT_TILE_SYSTEM (68) | source-verified | present |
| Drainage factors | #tileDrainageForSoilWater, #drainedWaterloggingFactor, #drainageNightEffects | source-verified | present |
| Blowout/repair | #tileBlowoutProbability, #applyTileBlowout, #repairTileBlowout | source-verified | present |

## End-to-end trace

- **Public tool/action:** `install_tile`, `repair_tile_blowout`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Tile install debits cash; Night drainage effects.
- **Engine mutation:** Persisted soil water.
- **Scheduler/Night:** drainageNightEffects; `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Blowout alerts disclosed.
- **Ledger/NAV:** Install/repair posted once.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
