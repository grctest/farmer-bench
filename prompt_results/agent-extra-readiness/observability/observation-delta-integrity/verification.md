# Verification - observation-delta-integrity farmer

## Environment and mode

- Workspace: `/workspace/farmer-bench` only.
- Batch rules: `prompt_results/_rerun/RULES.md` - source-only audit, no
  dispatcher probes, no live model, no full test suite, no edits outside the
  target folder.
- Runtime behavior: **not re-probed**. No fixed-seed delta probe was executed.
- Mount health: no Input/output error (EIO) encountered; no path skipped.

## What was verified (source reads)

| claim | method | result |
|---|---|---|
| `get_observation` registered/routed | `registry/observe.ts:312-320`; `registry.ts:134` | verified |
| `mode:'delta'` selects `observationDelta` | `runner/dispatcher-transcript.ts:48-60,97` | verified in code |
| `mode` is expressible to a provider | exported schema `registry.ts:1081-1084`; fallback JSON | **no** (OD-01) |
| Live caller exists | `dispatcher-transcript.ts:7,97`; public barrels | verified (OD-06) |
| Notice count vs capped changes | `observe.ts:3683-3685,4076-4087`; `observe-views.ts:31,4567-4576,5142-5143`; `observe-alerts.ts:2619-2640` | **not reconcilable** (OD-02) |
| Work-order count vs changes | `observe.ts:3683`; `observe-views.ts:4183-4190` | reconciles |
| Finance delta is exact subtraction | `observe.ts:4020-4044` | verified; no `?? 0` fabrication |
| Delta vs fidelity projection | `dispatcher-transcript.ts:91-97`; `observability.ts:87-95,152-160` | view noise enters the delta (OD-03) |
| New day returns full view | `observe.ts:4008-4018` | verified |

## What was not verified

- The cash-and-notice-producing action triad and the before/after delta were not
  executed (no run authorized).
- Cap rotation producing a phantom notice delta is reasoned from the source,
  not observed.

## Queries used (scoped to the workspace)

- `observationDelta|ObservationDelta|noticeCountDelta|workOrderCountDelta|financeDelta`
- `optionalChanges|recordChanges|MAX_OBSERVED_NOTICES|noticesDropped`
- `observationModeFromArgs|LAST_PROJECTED_OBSERVATION`
- `applyObservability|applyAgentObservability`
