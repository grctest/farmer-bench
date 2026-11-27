# Stage 11 — Failure modes and recovery (second grain truck)

Rejections are specific and state-preserving; the listed gaps are the remaining soft spots in the recovery story.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Rejection codes | source-verified | Specific codes are returned before mutation: `NO_CAPABLE_EQUIPMENT`, `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT` (`crop-haul.ts:36-41`), `FUEL_RESERVE_LOW`, `MACHINE_GROUNDED`, `SALE_REQUIRES_LIEN_RELEASE`, `TANK_FULL`, `PARLOR_OVER_CAPACITY`, `WITHDRAWAL_BLOCKED`. |
| Rollback | source-verified | `tools/registry/logistics.ts:1000-1035` consumes the delivery booking only after `createOperationWorkOrder` succeeds; `engine/scheduler/index.ts#reverseWorkOrderCosts` flips every posting of an unsettleable order exactly once. |
| Observation | source-verified | `engine/observe.ts:185-203` and `engine/observe-alerts.ts` publish reserve, service, cold-exposure and deadline alerts with enabling tools. |

## Complete trace

- **Recoverable** — each rejection names the next tool (`refuel`, `repair_machine`, `configure_machine`, `lay_up_machine`, `release_lien`).
- **Non-destructive** — no source path found that mints cash/inventory on a rejected action.
- **Harness** — guard paths return codes rather than throwing; no dispatcher probe was run.

## Stage verdict: **Partially functional**

Applicable findings: dist-fuel, truck-tank, config-obs.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
