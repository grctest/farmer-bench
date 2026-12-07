# Stage 1: Label gates

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Closed label check | `application-constraints.ts#checkApplicationLabel` (521-649) | source-verified | Guarded |
| Product labels as data | `application-constraints.ts#CROP_PROTECTION_LABELS` (696-...) | source-verified | Guarded |
| Drift threshold | `application-constraints.ts#DRIFT_MIN_WIND_MPH` (22) | source-verified | Guarded |
| Full-field scan records violations | `work-order-label-checks.ts#applySprayLabelChecks` (91-263) | source-verified | Guarded |
| Blocking taxonomy | `work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (276-283), `#STRICT_BLOCKING_LABEL_REASONS` (291-302) | source-verified | Guarded |
| Zoned gate | `work-order-label-checks.ts#checkZoneSprayBlocks` (363-512) | source-verified | Guarded |
| Policy selection | `work-order-label-checks.ts#strictLabelPolicy` (337-348) | source-verified | **Mismatch (NC-1)** |

## Per-stage trace

- **Tool/schema**: `spray_field` and zoned spray work orders; `strict`/`strictLabelMode`/`strict_label_mode` are accepted (`input-schema-fallbacks.ts:242`).
- **Registration/availability**: spray tools are phase-gated through the normal dispatcher.
- **Handler**: `createOperationWorkOrder` and the zoned fan-out call `applySprayLabelChecks` and `checkZoneSprayBlocks`.
- **Engine mutation**: a violation is recorded on the field (`recordViolation`) and a warning is returned; a blocking reason refuses before chemical is consumed.
- **Scheduler/Night caller**: not applicable to booking.
- **Persisted state/invariants**: `recordViolation` writes the field violation ledger.
- **Observation/alert**: warnings such as `under_rate`, `POLLINATOR_ADJACENCY`, `streaky_coverage`.
- **Ledger/NAV**: no booking on a block; a priced pass books the chemical and the violation.
- **Source symbol file:line**: `src/farmbench/engine/application-constraints.ts:521-649`; `src/farmbench/tools/work-order-label-checks.ts:276-348,363-512`.
- **Evidence class**: source-verified.

## The policy mismatch (NC-1)

`strictLabelPolicy` returns **true** when neither the legal context nor `state.runConfig.labelPolicy` is set (line 347). `grep labelPolicy src/farmbench` shows only the reads in `work-order-label-checks.ts`; nothing sets a default. The `spray_field` description (`registry/field-work.ts:357`) says standard is the default and strict must be passed. So an unconfigured run currently hard-blocks stage/pollinator/rate/wind cuts that the tool text says are priced. This makes the gate stricter than documented, not weaker.

Runtime: not re-probed.
