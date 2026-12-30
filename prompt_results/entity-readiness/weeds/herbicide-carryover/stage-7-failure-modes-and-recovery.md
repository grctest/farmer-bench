# Stage 7 — Failure modes and recovery

**Question.** Enumerate an out-of-stage tool, an over-large weed for mechanical control, a non-row-crop hoe, insufficient cash, a blocked label and a duplicate application. Verify each rejection is specific, non-destructive and recoverable.

**Gate verdict: Partial** (source-verified). Most rejections are specific, pre-state and recoverable; insufficient cash has no weed-pass gate and several mechanical rejections omit a machine-readable `enablingTool`.

## Evidence matrix

| Failure mode | Behaviour | Source | Evidence class |
| --- | --- | --- | --- |
| Out-of-stage tool (phase) | `start_work_order` is phase `M/A/E`; calling in a closed phase returns a phase-lock rejection with `lockedUntilPhase` (dispatcher phase gate and 3-strike lock); state unchanged | `src/farmbench/tools/registry/scheduler.ts:347–353`; `src/farmbench/runner/dispatcher.ts:1124`; `lat.md/tools.md` ("phase-lock rejections report `lockedUntilPhase`") | source-verified |
| Out-of-stage tool (weed stage) | Weeder on medium weeds is allowed at 0.55 efficacy (partial); mechanical on large weeds is refused at activation with `WEED_TOO_LARGE_FOR_MECHANICAL` (before binding, no charge); if the stage becomes large between activation and completion the completion path books `0.08` damage, a seed-spread seedbank bump and a `NOTICE-WEED-REJECTED-*` notice pointing to `spray_field` | `src/farmbench/tools/registry-work-order-activation.ts:981–999`; `src/farmbench/engine/crop-operations.ts:1800–1870` | source-verified |
| Over-large weed for mechanical | Activation returns `WEED_TOO_LARGE_FOR_MECHANICAL` with `weedStage`, `cropId`, reason "spray required"; no state change; completion path is the defensive backstop | `src/farmbench/tools/registry-work-order-activation.ts:981–999`; `src/farmbench/engine/application-constraints.ts:952–964` | source-verified |
| Non-row-crop hoe | Activation returns `HOE_NON_ROW_CROP` with `cropId` and reason; `ROW_SPACING_MISMATCH` for narrow rows; `CANOPY_CLOSED` for closed canopy; no state change | `src/farmbench/tools/registry-work-order-activation.ts:919–963` | source-verified |
| Insufficient cash | **No explicit rejection.** Activation and completion do not check cash; the cost is debited after completion in `settleAgronomyCharges` (`crop_protection` debit / `cash` credit), and `finance.cashCents` is simply reduced (`cashCents - totalChargeCents`). The invariant allows a negative cash balance. | `src/farmbench/engine/agronomy-charges.ts:26–118`; `src/farmbench/engine/agronomy.ts:2442`; `src/farmbench/engine/state/invariants.ts:286–291` | source-verified (defect, HC-05) |
| Blocked label | `spray_field` rejects over-rate with `LABEL_RATE_EXCEEDED` (enabling `spray_field`) and a repeated same-product pass with `DUPLICATE_SPRAY`; strict mode (or strict run config) rejects label reasons as `LABEL_VIOLATION` before any chemical is consumed | `src/farmbench/tools/registry/field-work.ts:400–437`; `src/farmbench/tools/work-order-label-checks.ts:344, 472`; `src/farmbench/engine/application-constraints.ts:15, 272–281` | source-verified |
| Duplicate application | `duplicateSprayForField` within `DUPLICATE_SPRAY_WINDOW_DAYS` (7) returns `DUPLICATE_SPRAY` with `enablingTool: 'spray_field'` and reason; no mutation | `src/farmbench/tools/registry/field-work.ts:420–437`; `src/farmbench/engine/application-constraints.ts:1157–1195` | source-verified |
| Clean-field mechanical pass | `WEED_PRESSURE_BELOW_THRESHOLD` with `minSeedbank: 0.1` and `enablingTool: 'scout_field'`; no charge | `src/farmbench/tools/registry-work-order-activation.ts:966–980`; `src/farmbench/engine/application-constraints.ts:874` | source-verified |
| Recoverability | Rejections return the input `state` untouched; work-order rejections occur before the order is created/activated; the plant-back rejection returns `enablingTool: 'advance_one_day'` and a `waitUntil` day/year when a spray order exists | `src/farmbench/tools/registry/field-work.ts:311–341`; `src/farmbench/tools/registry-work-order-activation.ts:904–1000` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `plant_field`, `start_work_order`, `activate_work_order`, `spray_field`, `scout_field` | `src/farmbench/tools/registry/field-work.ts`; `src/farmbench/tools/registry/scheduler.ts` | source-verified |
| Registration / availability | `field_work` phase `*`; `scheduler` phase `M/A/E`; provider-visible | `src/farmbench/tools/registry.ts:1006`, `:1092` | source-verified |
| Dispatcher validation / idempotency | Closed schema validation (`validateToolArgs`), alias normalization (`normalizeToolArgKeys`), content-addressed idempotency (`invokeTool`) | `src/farmbench/runner/tool-validation.ts:252`; `src/farmbench/tools/registry-types.ts:354`; `src/farmbench/runner/dispatcher.ts:961, 1124` | source-verified |
| Handler | Pre-state refusal returns (`{ state, code, data }`) from the relevant branch | `src/farmbench/tools/registry/field-work.ts:285–341`; `src/farmbench/tools/registry-work-order-activation.ts:904–1000` | source-verified |
| Engine mutation | Only on success; rejections leave `state` unchanged | same | source-verified |
| Scheduler / Night caller | Activation gate runs at `activate_work_order`; completion backstop runs in crop-operations then agronomy settles charges | `src/farmbench/engine/crop-operations.ts:1720–1870`; `src/farmbench/engine/agronomy.ts:2419` | source-verified |
| Persisted state / invariants | Rejected actions add no notices/ledger; accepted action notice ids are deduped | `src/farmbench/engine/crop-operations.ts:1800–1818` | source-verified |
| Observation / alert | `WEED_PRESSURE_BELOW_THRESHOLD` names `scout_field`; completion rejection notice names `spray_field` | `src/farmbench/tools/registry-work-order-activation.ts:977`; `src/farmbench/engine/crop-operations.ts:1805` | source-verified |
| Ledger / NAV settlement | No charge on rejection; accepted pass debits once at completion | `src/farmbench/engine/agronomy-charges.ts:26–118` | source-verified |

## Notes

- Missing `enablingTool` on the mechanical rejections is recorded as HC-07.
- `HOE_NON_ROW_CROP`/`WEED_TOO_LARGE_FOR_MECHANICAL` are specific and non-destructive; only the machine-readable next step is missing.

