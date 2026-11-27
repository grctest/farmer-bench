# Findings and fixes — Work-order lifecycle

Lens: work-order status transitions are legal and terminal orders cannot be rebound; refusals must be domain errors, not harness faults.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| WO-01 | High | Pause/cancel of a terminal order escapes as `HARNESS_ERROR` | Source-verified |
| WO-02 | Medium | Terminal rebinding handling is inconsistent across activation and scheduler tools | Source-verified |
| WO-03 | Low | `WORK_ORDER_OPERATIONS` includes two reserved operations with no work-order path | Source-verified |
| WO-04 | Low | No fixed-seed lifecycle probe executed | Scope note |

## Detail

### WO-01 — Pause/cancel of a terminal order escapes as `HARNESS_ERROR` (High; Source-verified)

**Evidence:**

- `src/farmbench/tools/registry/scheduler.ts:411-436` — `pause_work_order` calls `pauseWorkOrder(order,...)` with no status guard or try/catch.
- `scheduler.ts:457-476` — `cancel_work_order` calls `cancelWorkOrder(order,...)` the same way.
- `src/farmbench/engine/scheduler/work-orders.ts:1464-1469` — private `assertTransition` throws `TypeError` on an illegal edge; `ALLOWED` sets terminal states to `[]` (`work-orders.ts:473-475`).
- `src/farmbench/tools/tool-codes.ts:937-954` — an unexpected `TypeError` escaping a handler is classified `HARNESS_ERROR`, `harness:true`, which fails the attempt instead of scoring an agent mistake.

**Impact:**

- An agent attempting to cancel an already-complete order poisons the attempt as a harness fault rather than receiving a clean `rejected` result.
- This matches the prompt's suspected dead/advisory seam for these tools.

**Fix:**

- Pre-check terminal status in the `pause_work_order`/`cancel_work_order` handlers and return a registered domain code (for example `WORK_ORDER_TERMINAL` with `enablingTool`), or change `assertTransition` to throw a `FarmBenchError` with a stable code.

### WO-02 — Terminal rebinding handling is inconsistent across activation and scheduler tools (Medium; Source-verified)

**Evidence:**

- `src/farmbench/tools/registry-work-order-activation.ts:1043-1149` — wraps reserve/activate in try/catch and returns `VALIDATION_ERROR` with the TypeError message, so activation rebinding is clean.
- `scheduler.ts:411-476` — pause/cancel have no such wrapper (WO-01).

**Impact:**

- The same terminal order produces different error classes depending on which tool the agent calls.

**Fix:**

- Centralise terminal-status rejection in one helper used by every work-order mutation tool.

### WO-03 — `WORK_ORDER_OPERATIONS` includes two reserved operations with no work-order path (Low; Source-verified)

**Evidence:**

- `src/farmbench/engine/scheduler/work-orders.ts:16-45` — `store_grain` and `draw_grain` are listed with a comment that storage tools reject capacity failures directly instead of minting orders.

**Impact:**

- An agent reading the vocabulary may expect these operations to be schedulable.

**Fix:**

- Mark reserved operations in the published schema/view or remove them from the advertised set.

### WO-04 — No fixed-seed lifecycle probe executed (Low; Scope note)

**Evidence:**

- `bun` is not on PATH; no `farmbench run --seed 1` dispatcher lifecycle probe was captured.
- All findings are source-verified via exact symbol/line chains.

**Impact:**

- Runtime classification of the terminal-order `TypeError` is inferred from the documented classifier, not observed in a full run.

**Fix:**

- Run a seed-1 session that creates, completes, then pauses the same order and record the envelope code and `harness` flag.

## Verification method

- **Source-verified**: direct reads of the cited `src/` symbols and their live-caller chains; line numbers refer to the current checkout.
- **Runtime-probed**: Node 26 native TypeScript stripping (`node --input-type=module`, with a `bun:sqlite` loader shim where the import graph required it). No live model provider was invoked; no fixed-seed `farmbench` dispatcher run was performed because `bun` is not on PATH in this environment.
- Probes used deterministic in-process inputs only; the seed is not a factor in these pure-function probes.
