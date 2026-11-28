# Stage — Failure modes and recovery (seed-* / variety ids)

Insufficient inventory, non-integer quantity, unknown crop/SKU and cash shortfall are specific non-destructive codes; out-of-band population is a warning, not a reject (residual friction).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Insufficient inventory | input-market.ts:1297-1330 INSUFFICIENT_INVENTORY | source-verified | present |
| Integer quantity | VALIDATION_ERROR on non-integer (:1305-1318) | source-verified | present |
| Out-of-band | population_out_of_band warning only (:800-806) | source-verified | soft gate |

## End-to-end trace

- **Public tool/action:** `plant_field`, `order_input`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Guard returns `{state,code}` without mutation.
- **Engine mutation:** None on reject.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** No mint on reject.
- **Observation:** Enabling tool disclosed.
- **Ledger/NAV:** Nothing posted on reject.

## Related findings

- F-02 (soft band gate).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
