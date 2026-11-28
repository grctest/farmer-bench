# Stage — Soil state and quality (river_bottom_80 (River bottom 80))

`createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES`, `fieldCapacityMmForTexture`/`wiltingPointMmForTexture`, `phQualityFactor`, `nutrientSufficiency`, `applyLime` and `nutrientMassBalance` reach biological yield; `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000` (line 251, module-private) applies a 0.5–1.1 clamp with compaction/deep/stone write-downs at :395 and :845.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Soil creation | soil.ts#createSoil, #SOIL_NITROGEN_BASELINES, #SOIL_TEXTURES | source-verified | present |
| NAV adjustment | scoring.ts:251,395,845 | source-verified | present |
| Yield path | agronomy/crop-nutrients consume soil state | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_field_status`, `apply_lime` work order.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Soil state derived from catalog.
- **Engine mutation:** Soil quality feed yield and NAV.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Soil fields disclosed.
- **Ledger/NAV:** Soil-quality NAV adjustment live.

## Related findings

- F-01 (private constants).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
