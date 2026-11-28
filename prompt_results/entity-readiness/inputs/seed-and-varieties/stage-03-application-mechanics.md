# Stage — Application mechanics (seed-* / variety ids)

Population now has a **live order-time caller** (`seedRateSeedsPerAcre` at registry-work-order-planting.ts:796) producing an out-of-band warning, and a public read tool exposes the per-crop population — a partial fix of the stale 'population is only a catalog claim' finding. The persisted stand still stores only a normalized `populationFactor` plus a canola-only target.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Order-time population | registry-work-order-planting.ts:796-806 out-of-band warning | source-verified | present (new) |
| Public population read | registry/w3-read-tools.ts:380-392 band/planted/final stand | source-verified | present (new) |
| Persisted stand | crop-completion.ts:1025 populationFactor; :1026-1028 canola-only targetPlantsPerAcre | source-verified | partial |
| Variety effect | crop-completion.ts:971-993 variety sensitivity reweighting | source-verified | present |

## End-to-end trace

- **Public tool/action:** `plant_field` work order; `get_seed_population` read tool.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** registry-work-order-planting.ts computes effective seeds/ac and population warning before booking.
- **Engine mutation:** `applyCropWorkOrderCompletion` (crop-completion.ts) → `createCropStand` (phenology.ts:352).
- **Scheduler/Night:** Plant work order binds/queues then completes; `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** Stand carries `populationFactor`, not a generic persisted seeds/ac row.
- **Observation:** Warning and read tool disclose band.
- **Ledger/NAV:** Seed expense consumed from inventory lot once.

## Related findings

- F-02 (population not fully persisted into stand).

## Resolved / now-fixed since prior audit

**Partially fixed:** stale F-02's observability half is resolved — a live out-of-band plant-order warning and a public per-crop population read tool now exist. The persistence half remains open.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
