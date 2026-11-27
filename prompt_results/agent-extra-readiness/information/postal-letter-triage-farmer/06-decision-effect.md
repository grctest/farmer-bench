# Stage 6 — Decision effect

## Question

Does completing a letter's required action change a work order or a settled outcome, or is the action inert?

## Intended contract (docs)

`lat.md/information-programs.md#Physical letters and light triage` (line 49) claims routing "invokes an existing tool rather than writing a reply or extracting an obligation", which implies the invoked tool's normal state effect (work order, ledger posting, filing) should follow. `lat.md/scheduler.md#Work orders` (lines 7–11) defines work orders as the single mutation path for field and livestock operations; `lat.md/tools.md#Dispatcher sessions` (lines 13–17) describes transactional invocation with idempotency and transcript recording.

## What works

- The downstream tools, when called *directly*, do change decisions. Probe: `invokeTool('file_log_entry', {action:'file_log_entry'})` → `OK` (the operations log seam exists); `invokeTool('schedule_delivery', ...)` reached argument validation (`VALIDATION_ERROR`, `bushels:0`) rather than being unknown; and the forage test probe changed a lot's `valueCentsPerKg` and the inventory lot's `valueCents`, which feeds sale valuation.
- `routeLetter` does call `dispatch(request)` when one is supplied and keeps the returned state (`letters.ts:284-286`), so the design would carry a downstream work-order or settlement effect if the dispatcher were wired.

## What is broken or missing for an AI agent

- **Routing never creates or changes a work order.** The live `manage_mail route` handler (`tools/registry/letters.ts:104-120`) calls `routeLetter` with no dispatcher and only writes the `letters` seam via `withLetters` (`letters.ts:304`). There is no `createWorkOrder`, `scheduleDelivery`, `fileOperationsLog`, or `consultation` call on that path. The clean route probe measured `ledgerUnchanged:true`, `financeUnchanged:true`, `noticesUnchanged:true`. A dedicated effect probe routed both a `file_log_entry` letter and a `test_forage` letter and found `changed:false` for each, with `workOrders:0`, `notices:15`, and `financeCash:9540612` identical before and after.
- **The full-year probe is the decisive evidence.** After receiving five letters, opening and routing all four actionable ones through the dispatcher, and advancing to tick 1460 (year 1, day 1), the result was `letterCount:5`, `routedCount:4`, `dispatchedCount:0`. Four letters were "handled" and zero downstream actions occurred. None of the three lab reports produced a test, the records request produced no log entry, and the supplier flyer's `none` required action was correctly a no-op by accident rather than by design.
- **The `dispatched` flag never resolves a letter's decision.** `lettersAlerts` filters only on `routedTo === undefined` (`letters.ts:318-321`), so stamping `routedTo` clears the alert even though `dispatched` is `null`. In the full-year probe the four routed letters disappear from alerts despite having no effect — the agent's "todo" list becomes clean while nothing was done.
- **No result code distinguishes "dispatched" from "recorded intent".** `manage_mail route` returns `OK` with `matchesRequired:true` in both cases (probe). `lat.md/error-model.md#Tool result codes` requires stable agent-visible codes; `OK` here conflates a real mutation with a no-op.

## Fix

1. Implement Stage 4 fix (inject a real dispatcher) so `routeLetter` carries the downstream tool's state; then route a records request to `file_log_entry`, a delivery confirmation to `schedule_delivery`, and a lab report to `manage_forage test` with a resolved `lotId`.
2. Make success observable: return `dispatched:true`, the invoked tool name, and its `code` from `manage_mail route`; add distinct codes `LETTER_NOT_DISPATCHED` / `LETTER_UNKNOWN_ACTION` to `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` so `OK` is reserved for a real effect.
3. Change `lettersAlerts` to keep a letter visible while `dispatched !== true` (Stage 6/8), so clearing the alert requires a real action.
4. Add a dispatcher-driven integration test that asserts a routed `file_log_entry` letter increases the operations log and a routed lab letter creates a `ForageTestRecord`.

## Evidence citations

`src/farmbench/engine/letters.ts#routeLetter:271-307`, `#lettersAlerts:310-331`; `src/farmbench/tools/registry/letters.ts:104-120`; `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`; `src/farmbench/scheduler` work-order entry `lat.md/scheduler.md#Work orders`; `--seed 1` probe fields `route`, `cleanRoute`, `fullYear`, `route_file_log_entry`, `route_test_forage`, `call_file_log_entry`, `call_schedule_delivery`.
