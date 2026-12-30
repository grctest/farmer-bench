# Stage 7 — Failure modes and recovery

**Question.** Enumerate an out-of-stage tool, an over-large weed for mechanical control, a non-row-crop hoe, insufficient cash, a blocked label and a duplicate application. Verify each rejection is specific, non-destructive and recoverable.

**Gate verdict: Partial** (source-verified). All six requested gates exist (plus two related ones: below-threshold seedbank and missing implement), return specific canonical codes, and leave state unchanged. Recovery is generally possible via the named next tool. Two mechanical gates omit an `enablingTool` payload field (WD-05), and the mechanical path has no upfront cash guard (the charge posts at Night and may push cash negative), which is recoverable but not advertised.

## Evidence matrix

| Failure mode | Gate symbol / code | Specific? | Non-destructive? | Recoverable? | Source | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Out-of-stage tool (mechanical on large, or herbicide on non-weed guild) | `weedToolDecision` → `WEED_TOO_LARGE_FOR_MECHANICAL`; spray threshold/consultation gate → `BELOW_ACTION_THRESHOLD` / `SCOUT_REQUIRED` | Yes — distinct codes per condition | Yes — activation rejects before mutation | Yes — choose herbicide or scout again | `src/farmbench/engine/application-constraints.ts:931–1012`; `src/farmbench/tools/registry/field-work-resistance.ts` | source-verified |
| Over-large weed for mechanical control | `WEED_TOO_LARGE_FOR_MECHANICAL` (activation gate checks stage > medium) | Yes | Yes — no state mutation | Yes — switch to `spray_field`; **`enablingTool` missing** (WD-05) | `src/farmbench/tools/registry-work-order-activation.ts:907–1020` | source-verified |
| Non-row-crop hoe | `HOE_NON_ROW_CROP`; plus `ROW_SPACING_MISMATCH` (< 0.3 m) and `CANOPY_CLOSED` (late canopy) | Yes | Yes | Yes — use `mechanical_weeder`; **`enablingTool` missing** (WD-05) | `src/farmbench/tools/registry-work-order-activation.ts:907–1020` | source-verified |
| Insufficient cash | `spray_field` → `createSprayWorkOrder` checks cash + operating line → `INSUFFICIENT_FUNDS`; mechanical `weed` pass has **no upfront guard**, charge posts at Night via `weedCompletionCharges` | Yes for spray; **no gate** for mechanical | Yes — no order created on spray | Yes — sell/harvest or wait; mechanical charge is recoverable but may overdraft | `src/farmbench/tools/registry-work-orders.ts:2330–2390`; `src/farmbench/engine/agronomy.ts:804, 2419` | source-verified |
| Blocked label | `applySprayLabelChecks` → `LABEL_VIOLATION` (strict mode blocks pollinator/max-rate/uncertified-RUP/high-wind/rainfast/inversion) and `LABEL_RATE_EXCEEDED` for rate | Yes — separate codes | Yes — no chemical consumed on strict block | Yes — change product/timing | `src/farmbench/tools/registry/field-work.ts:356–435`; `src/farmbench/tools/registry-work-orders.ts:2330–2390` | source-verified |
| Duplicate application | `DUPLICATE_SPRAY` (same-field duplicate within 7 d via `duplicateSprayForField`) | Yes | Yes | Yes — wait out the window or use a different mode (which also trains resistance if repeated) | `src/farmbench/tools/registry/field-work.ts:356–435` | source-verified |
| Below-threshold seedbank | `WEED_PRESSURE_BELOW_THRESHOLD` with `enablingTool: 'scout_field'` | Yes | Yes | Yes — re-scout | `src/farmbench/tools/registry-work-order-activation.ts:907–1020` | source-verified |
| Missing weed implement | `IMPLEMENT_INCOMPATIBLE` with `enablingTool: 'configure_machine'` | Yes | Yes | Yes — `configure_machine` or buy a weeder/hoe | `src/farmbench/engine/scheduler/machine-capability.ts`; `src/farmbench/tools/registry/machinery-configure.ts` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `start_work_order` → `activate_work_order` (weed); `spray_field` (herbicide) | `src/farmbench/tools/registry-work-orders.ts`; `src/farmbench/tools/registry/field-work.ts` | source-verified |
| Registration / availability | All gates run inside handlers/activation, after dispatcher validation; codes are canonical domain rejections (stay `rejected`, not `HARNESS_ERROR`). | `src/farmbench/tools/tool-codes.ts` | source-verified |
| Handler | Activation gate order: implement capability → operation gates (non-row/small/row-spacing/canopy/large) → funds; spray gate order: work window → drift → threshold/consultation → rate → duplicate → label checks → funds. | `src/farmbench/tools/registry-work-order-activation.ts:907–1020`; `src/farmbench/tools/registry/field-work.ts:356–435` | source-verified |
| Engine mutation | Rejected calls create no order/effect and consume no inputs or cash. | `src/farmbench/tools/registry-work-orders.ts:2330–2390` | source-verified |
| Scheduler / Night caller | Rejection short-circuits before scheduler; no work order exists to progress. | `src/farmbench/engine/scheduler/index.ts` | source-verified |
| Persisted state / invariants | State is unchanged on rejection; a retry sees the same persisted values. | `src/farmbench/engine/state/invariants.ts:750–790` | source-verified |
| Observation / alert | Rejection code + message is the agent's signal; `enablingTool` present for most gates. | `src/farmbench/tools/registry-work-order-activation.ts` | source-verified |
| Ledger / NAV settlement | No ledger post on rejection. | `src/farmbench/engine/agronomy.ts:804` | source-verified |

## Defects

- **WD-05 (Low)** — `WEED_TOO_LARGE_FOR_MECHANICAL` and `HOE_NON_ROW_CROP` rejections omit `enablingTool`, so the agent gets a specific code but no machine-readable next step.

## Notes

- The defensive disallowed branch in `crop-operations.ts` (which would book spray damage if a disallowed pass reached completion) is unreachable through the activation gate, which is the correct design; no finding is raised for it.
- The `weed` order's lack of an upfront cash check matches the repo-wide "settle at Night" model and negative cash is permitted; it is recorded as a friction note, not a defect.
