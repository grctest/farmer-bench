# Stage — Failure modes and recovery (crop protection SKUs)

Certification/specialty, label, threshold and resistance refusals are specific and non-destructive; queued orders have an `activate_work_order` path.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Label violation | work-order-label-checks.ts#applySprayLabelChecks (91) | source-verified | present |
| Queue/activate | field-work.ts:186; registry-work-order-activation.ts | source-verified | present |
| Result codes | tools/tool-codes.ts#TOOL_RESULT_CODES | source-verified | present |

## End-to-end trace

- **Public tool/action:** `spray_field`, `activate_work_order`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Guard returns rejection before chemical consumption.
- **Engine mutation:** None on reject.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** No debit on reject.
- **Observation:** Codes specific.
- **Ledger/NAV:** Nothing posted on reject.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
