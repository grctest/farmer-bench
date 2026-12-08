# Stage 5 - Minimum standard

Trace `WELFARE_MINIMUM_STANDARD`; is falling below it enforced on delivery?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Constant | 50 | `src/farmbench/engine/livestock-constants.ts:7` | source-verified |
| Re-export | `livestock-welfare.ts:24`, `livestock-processing.ts:40` | source-verified |
| Processor floor | reason `welfare below processor floor` | `src/farmbench/engine/livestock-processing.ts:973-974` | source-verified |
| Delivery floor alias | `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` | `src/farmbench/engine/livestock-processing.ts:480-481` | source-verified |
| Cull-health gate | `reasons.push('WELFARE')` | `src/farmbench/engine/livestock-health.ts:420`, `:451` | source-verified |
| Direct product sale | discount only, no refusal | `src/farmbench/tools/livestock/registry-livestock-sales.ts:953-954` | source-verified |

## Trace

Below 50 the processor gate rejects the load and the pickup outcome flags a welfare refusal
risk. The direct product sale applies the sub-50 discount but does not refuse, so "minimum
standard" is a hard gate at delivery outlets, not at every outlet.

## Verdict

Fully functional at delivery. Direct-sale behaviour is a design nuance (F24-2).
