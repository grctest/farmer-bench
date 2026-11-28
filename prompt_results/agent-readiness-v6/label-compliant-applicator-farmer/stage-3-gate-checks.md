# Stage 3: gate checks

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Pure checker first refusal is preserved | n/a (engine helper) | `checkApplicationLabel` defined once, live callers | `applySprayLabelChecks` merges `first.reason` into the full reason list | n/a | `recordViolation` per mapped reason | Warning strings in tool result | n/a | application-constraints.ts:343, work-order-label-checks.ts:183-191 | source-verified |
| Public booking refuses only legal-mirror cuts | `spray_field` | `createSprayWorkOrder` runs both block checkers before inventory reservation | Returns `LABEL_VIOLATION` with per-zone/field blocks | n/a | No state mutation on block | Codes carry `blocks` detail | n/a | registry-work-orders.ts:1617-1664 | source-verified |
| Strict cuts refuse before chemical use | `spray_field` with `strict` | `isBlockingLabelReason(reason, strict)` | Strict set blocks at creation and activation | n/a | n/a | `LABEL_VIOLATION` | n/a | work-order-label-checks.ts:291-313,447,482 | source-verified |
| Non-blocking cuts are priced, not refused | `spray_field` | `applySprayLabelChecks` records violations and warnings | `recordViolation` + priced spray standing multiplier | Night inspection lottery consumes violations | compliance violation seam | warnings in result | violations/standing affect priced spray | work-order-label-checks.ts:194-213 | source-verified |

## Complete source trace

The pure checker `checkApplicationLabel` is called by `applySprayLabelChecks`, which merges its first refusal into a full `applicationViolationReasons` scan. The public booking policy is separate: `createSprayWorkOrder` first runs `checkZoneSprayBlocks` (only under `realism_v1` with explicit zones) and `checkStandardSprayBlocks` (always), returning `LABEL_VIOLATION` before any inventory reservation; only then does it call `applySprayLabelChecks`, whose violations are priced rather than refused. Strict mode widens the refusing set, but only when the caller supplies the flag (L-01), and the legal context feeding both checkers remains caller-overridable (L-02).

## Stage findings

- L-01: strict gate is a per-call override rather than a state policy.
- L-02: legal timing/buffer inputs are caller-overridable at booking.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
