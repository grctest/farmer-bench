# Stage 3 — Gate checks

Trace `spray_field` → `createSprayWorkOrder` → `checkApplicationLabel` / `applicationViolationReasons` / `applySprayLabelChecks`, and distinguish the pure checker's first refusal from the public booking policy.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `spray_field` (`action: spray`, phase `M/A/E`, domain `field_work`) once (`field-work.ts:352-363`) |
| Reachable | Partial | drift pre-gate can refuse before booking when seeded drift risk exceeds tolerance (`field-work.ts:374-398`) |
| Executed | Pass | handler → `createSprayWorkOrder` (`registry-work-orders.ts:2036`) |
| Effective | Partial | standard path is effectively strict by default (finding L-B) |
| Observable | Pass | `LABEL_VIOLATION` returns per-reason `blocks`; warnings returned on booked passes |
| Settled | Partial | violations persisted via `recordViolation`; inventory reserved only on booking |
| Repeatable | Partial | duplicate spray window guards accidental double-dosing (`application-constraints.ts:1168-1202`) |

## Per-stage trace

- **Tool / schema:** `spray_field`; schema fallbacks include `rateLPerAc`, `strict`, `strictLabelMode` (`src/farmbench/tools/input-schema-fallbacks.ts:242`).
- **Registration / availability:** `fieldWorkToolEntries` (`field-work.ts:352`).
- **Handler:** `createSprayWorkOrder` (`registry-work-orders.ts:2036`); pure checker `checkApplicationLabel` (`application-constraints.ts:521`) and full scan `applicationViolationReasons` (`:1487`).
- **Engine mutation:** `applySprayLabelChecks` records a violation for every priced cut (`work-order-label-checks.ts:91-263`); `createOperationWorkOrder` then creates the order.
- **Scheduler / Night caller:** `maybeActivateCropWorkOrder` (`registry-work-orders.ts:2139`); completion settlement lives in `applySprayWorkOrder` (stage 6).
- **Persisted state / invariants:** `compliance` violations, inventory reservation, work order.
- **Observation / alert:** response `warnings` and `LABEL_VIOLATION.data.blocks`.
- **Ledger / NAV:** chemical cost debited on completion (stage 6).
- **Source symbols:** `[[src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks]]`, `[[src/farmbench/engine/application-constraints.ts#checkApplicationLabel]]`, `[[src/farmbench/engine/application-constraints.ts#applicationViolationReasons]]`.
- **Evidence class:** source-verified.

## Key observations

- The pure checker returns the **first** refusal in a fixed order (wind → drift → inversion → rainfast → temperature → max rate → annual → RUP → stage cutoff → crop → stage window → plant-back → pollinator → buffer → PHI → REI). The tool uses the full scan, so a legal-mirror cut behind an earlier priced cut is still surfaced in the zone path (see stage 4).
- `applySprayLabelChecks` records violations but does not refuse; refusal is decided only by the legal-mirror block sets (stage 5).
- `strictLabelPolicy` returns `true` when neither the call nor the run config names a policy (`work-order-label-checks.ts:337-348`). No source writes `runConfig.labelPolicy` (grep over `src/farmbench`), so the documented "standard prices … while still booking" path is not the default.

**Stage verdict: Partially functional.**
