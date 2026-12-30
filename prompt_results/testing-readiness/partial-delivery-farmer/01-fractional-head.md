# Fractional head

## Scope

`removeHeadAndValue` must reject or round safely; no fractional animal may be invented or destroyed.

## Design intent

- [doc] `lat.md/livestock-systems.md#Movement, processing, and reportables`: "Every live-animal and livestock-product outlet funnels through the authoritative gate ... whose stable codes cover standstill, control-zone, quarantine, withdrawal, traceability, deadstock, certificate and immature-batch refusals."
- [doc] `lat.md/error-model.md#Validation boundaries`: handler input guards return a structured rejection (`VALIDATION_ERROR`) with the original state, so malformed agent arguments never reach `classifyToolError` as a harness fault.
- [source-verified] `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (line 140) rejects any `requestedHead` that is not a non-negative safe integer with `RangeError('head removal must be a non-negative integer')`; it never floors or invents a head unit.
- [source-verified] The direct callers all parse head with `numberArg` and reject with `!Number.isSafeInteger(headCount) || headCount <= 0`:
  - `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (line 2852)
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts` auction (line 276) and processor delivery (line 519)
  - `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (line 1020), `process_livestock` (1196), `euthanize_livestock` (1679), `rehome_livestock` (1804)
  - `src/farmbench/tools/registry/markets.ts#send_to_processing` (line 1906)
- [source-verified] Dispatcher guards also reject non-finite numbers (`canonicalHash` throws `TypeError` before the handler runs).

## Runtime observations (seed 1)

Opening herd: `H-001`, layer, head `60`, value `48000` cents.

| Call | `ok` | `status` | `code` | State hash | Herd after |
|---|---|---|---|---|---|
| `manage_livestock action=sell head=1.5` | false | rejected | `VALIDATION_ERROR` | unchanged | 60 head / 48000 |
| `cull_livestock headCount=1.5` | false | rejected | `VALIDATION_ERROR` | unchanged | 60 head / 48000 |
| `send_to_processing headCount=1.5` | false | rejected | `VALIDATION_ERROR` | unchanged | 60 head / 48000 |
| `process_livestock headCount=1.5` | false | rejected | `VALIDATION_ERROR` | unchanged | 60 head / 48000 |

- [runtime-probed] `head=-1` and `head=0.0001` also return `VALIDATION_ERROR`; `head=NaN`/`Infinity` throw `TypeError: Canonical JSON does not allow non-finite numbers` at the dispatcher idempotency hash before the handler runs.
- [runtime-probed] Direct `removeHeadAndValue(herd, 1.5)` throws `RangeError: head removal must be a non-negative integer`; the same is true for `-1`, `NaN`, `Infinity` and `0.0001`.
- [runtime-probed] `assertStateInvariants` passed after every rejected call; the state hash was identical before and after the whole fractional block.

## Score effects

No state mutation, no ledger posting, no cash change and no NAV effect on any fractional-head rejection. [runtime-probed]

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** — fractional head is rejected at the handler boundary and inside `removeHeadAndValue`; no fractional animal is created or destroyed.
