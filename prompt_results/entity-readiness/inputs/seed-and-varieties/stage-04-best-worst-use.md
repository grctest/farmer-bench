# Stage — Best and worst use (seed-* / variety ids)

Out-of-band populations are warned at plant order and flows into the normalized `populationFactor` and yield ceiling; extreme under-rate also drives resistance effects in the spray path. No crop-specific saved-seed rule covers flower hybrids (see flower audit).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Population warning | registry-work-order-planting.ts:800-806 | source-verified | present |
| Yield population factor | crop-completion.ts:924,952 | source-verified | present |
| Variety coverage | varietiesForCrop/rankVarieties (varieties.ts:189,198); flowers absent | source-verified | gap |

## End-to-end trace

- **Public tool/action:** `plant_field`, `get_seed_population`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Band comparison; no out-of-band hard reject.
- **Engine mutation:** populationFactor feeds yield potential.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141) + `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** Stand populationFactor persists.
- **Observation:** Warning text `population_out_of_band:<n>:<min>_<max>`.
- **Ledger/NAV:** No separate penalty posted.

## Related findings

- F-02, F-04 (variety coverage).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
