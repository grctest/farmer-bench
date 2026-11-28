# Stage — Failure modes and recovery (flower_seed_and_plugs)

Guards for unknown SKU, insufficient cash, stock cap/supplier constraint, deposit-without-delivery, cancellation, wrong-crop lot, no seed at plant order and license refusal are specific and non-destructive; no double-post or inventory mint on rejection found.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Insufficient inventory/cash | input-market.ts#requireSeedInventoryForPlantOrder; INSUFFICIENT_FUNDS | source-verified | present |
| Identity/license | SEED_LICENSE_REQUIRED, LICENSE_REQUIRED | source-verified | present |
| Rollback | #cancelInputOrder posts nothing | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input`, `plant_field`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Guard returns code without mutation.
- **Engine mutation:** None on reject.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** No mint on reject.
- **Observation:** Enabling tool disclosed.
- **Ledger/NAV:** Nothing posted on reject.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
