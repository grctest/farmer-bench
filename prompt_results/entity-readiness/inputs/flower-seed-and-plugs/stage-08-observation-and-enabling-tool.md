# Stage — Observation and the enabling tool (flower_seed_and_plugs)

`buildObservation` and `availableToolsForState` disclose on-order/inventory seed, lead time and crop identity; the plant-order gate requires a matching lot, though `REFUGE_ENABLING_TOOL`-style gates are not extended to flowers specifically.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Observation | `buildObservation` (observe.ts:2377), `noticeEnablingTool`/`namedDeadlines` (observe-alerts.ts). | source-verified | present |
| Availability | registry.ts#availableToolsForState (714) | source-verified | present |
| Plant gate | input-market.ts:1297 with enablingTool | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_observation`, `get_seed_population`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Read-only + availability predicate.
- **Engine mutation:** None.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** n/a
- **Observation:** `buildObservation` (observe.ts:2377), `noticeEnablingTool`/`namedDeadlines` (observe-alerts.ts).
- **Ledger/NAV:** None.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
