# Findings and fixes — Work-order lifecycle

Lens: work-order status transitions are legal and terminal orders cannot be rebound; refusals must be domain errors, not harness faults. Re-verified against current `src/` this run; stale content replaced.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| WO-01 | High | Pause/cancel of a terminal order escapes as `HARNESS_ERROR` | OPEN — source-verified + runtime-probed |
| WO-02 | Medium | Terminal rebinding handling is inconsistent across activation and scheduler tools | OPEN — source-verified |
| WO-03 | Low | `WORK_ORDER_OPERATIONS` includes two reserved operations with no work-order path | OPEN — source-verified |
| WO-04 | Low | No fixed-seed lifecycle probe executed | RESOLVED — bun probe captured |

**Open findings: 3 (1 High, 1 Medium, 1 Low). One scope note resolved.**

## Detail

### WO-01 — Terminal pause/cancel escapes as `HARNESS_ERROR` (High; source-verified + runtime-probed)

- `src/farmbench/tools/registry/scheduler.ts:418-443,464-483` call `pauseWorkOrder`/`cancelWorkOrder` with no guard or try/catch.
- `src/farmbench/engine/scheduler/work-orders.ts#assertTransition:1464-1469` throws `TypeError`; `ALLOWED.complete/cancelled/failed = []` (473-475).
- `src/farmbench/tools/tool-codes.ts#classifyToolError:941-954` maps an unexpected `TypeError` to `HARNESS_ERROR`, `harness:true`.
- **runtime-probed** — both `pauseWorkOrder` and `cancelWorkOrder` on a `complete` order threw `TypeError` and classified as `HARNESS_ERROR`.
- **Fix** — pre-check terminal status in the handlers and return a registered domain code, or throw `FarmBenchError` from `assertTransition`.

### WO-02 — Inconsistent terminal handling (Medium; source-verified)

- `src/farmbench/tools/registry-work-order-activation.ts:1043-1149` wraps activation in try/catch → `VALIDATION_ERROR`; scheduler pause/cancel (stage 5) do not.
- **Fix** — centralise terminal rejection in one helper used by every work-order mutation tool.

### WO-03 — Reserved operations in the vocabulary (Low; source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts:40-44` lists `store_grain`/`draw_grain` as reserved; synchronous storage tools reject capacity failures directly.
- **Fix** — mark reserved operations in the published view or remove them from the advertised set.

### WO-04 — Scope note resolved (Low)

- bun v1.4.5 reproduced the terminal-order classification directly; WO-01 is now runtime-probed.

## Now-fixed items (previous claims that no longer hold)

- " The `TypeError` classification is only inferred, not observed " — **resolved**: direct runtime probe captured `HARNESS_ERROR`/`harness:true`.
- No source fix was observed for WO-01..WO-03; all remain open.

## Verification method

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5 direct calls to engine helpers and `classifyToolError`; no live model provider invoked.
