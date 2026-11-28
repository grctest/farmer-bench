# Stage — Identity, catalog and discovery (river_bottom_80 (River bottom 80))

`river_bottom_80` loads from `parcels.json` with 80 acres, soil class A, features flood_risk, acquirable (no starting lease); catalog price 520,000¢/acre, annual rent null (engine-derived if leased). `parseParcelCatalog`, `LandParcelState` (state/land-state.ts) and `FieldState` carry state-derived acres/soil/tenure/rent/market value; `get_field_status`/`get_land_auctions` expose the features.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Parcel catalog | catalog/data/parcels.json (source-read) | source-verified | present |
| State | engine/state/land-state.ts#LandParcelState; field-state.ts#FieldState | source-verified | present |
| Discovery | tools/registry/observability.ts#get_field_status; markets/land auctions | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_field_status`, `get_land_auctions`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Catalog parse into state.
- **Engine mutation:** None at identity stage.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** Parcel/field state; `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** Features disclosed.
- **Ledger/NAV:** None.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
