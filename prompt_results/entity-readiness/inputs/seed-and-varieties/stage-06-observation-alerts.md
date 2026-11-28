# Stage — Observation and alerts (seed-* / variety ids)

`get_seed_population` discloses band, planted and final-stand counts with `enablingTool: 'plant_field'`; stand target plants are disclosed for replant alerts.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Population read tool | registry/w3-read-tools.ts:380-392 | source-verified | present |
| Replant alert | observe-alerts.ts:1017-1025; observe-views.ts:2079 | source-verified | present |
| Opportunities | `buildObservation` (observe.ts:2377), `noticeEnablingTool`/`namedDeadlines` (observe-alerts.ts). | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_seed_population`, `get_field_status`, `get_replant_advice`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Read-only tools.
- **Engine mutation:** None.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** Stand target read from state.
- **Observation:** `buildObservation` (observe.ts:2377), `noticeEnablingTool`/`namedDeadlines` (observe-alerts.ts).
- **Ledger/NAV:** None.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
