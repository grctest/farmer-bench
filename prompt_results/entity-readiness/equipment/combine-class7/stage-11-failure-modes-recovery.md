# Stage 11 — Failure modes and recovery — Combine (used class 7) (`combine_class7`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: codes registered | `tools/tool-codes.ts (IMPLEMENT_INCOMPATIBLE, DUE_SERVICE, MACHINE_LAID_UP, IMPLEMENT_INCOMPATIBLE, INSUFFICIENT_FUNDS, SALE_REQUIRES_LIEN_RELEASE, etc.)` |
| source-verified: enabling-tool map | `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:2208` |
| source-verified: grain-tank-full and header mismatch codes | `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:2260` |

## Full implementation trace

**Rejections.** Breakdown → `repair_machine`/`schedule_maintenance`; empty tank → `refuel`; grounded field → repair; cold start → `lay_up_machine`/winter diesel; overdue calibration → `calibrate_equipment`; missing parts → shop/order; lien-blocked sale → `release_lien`; rejected configure → `configure_machine`.

**Non-destructive.** Handler failures return the original state; the dispatcher maps unregistered codes to `HARNESS_ERROR`, and all listed rejection codes are registered in `tool-codes.ts`.

**Rollback.** A rejected work order consumes no hours, cash, inventory or chemical; `machineCapabilityVerdict` failures happen before state stamps are written.

**Retry.** Once the named enabling tool runs, the same call succeeds; no hidden state is required.

**Observation.** Notices are severity-sorted and carry enabling tools through `noticeEnablingTool`, which validates names against provider-visible tools.

## Conclusion

Every enumerated failure is specific, non-destructive and recoverable. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
