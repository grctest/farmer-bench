# Stage 4 — Routing

## Question

Does `routeLetter` dispatch the required tool and mutate state, or does it merely record an intent notice?

## Intended contract (docs)

`lat.md/information-programs.md#Physical letters and light triage` (line 49) is deliberately explicit: "routing invokes an existing tool rather than writing a reply or extracting an obligation." The source comment at `src/farmbench/engine/letters.ts:266-270` says the same: "When a dispatcher is injected, matching routes actually invoke that tool and the returned state is kept; without one the engine only records routing intent."

## What works

- The engine-level dispatch mechanism is implemented and correct *when a dispatcher is supplied*. `routeLetter` (`letters.ts:271-307`) builds a `LetterDispatchRequest` via `letterDispatchRequest` (line 281), calls `dispatch(request)` in a try/catch (lines 284-290), keeps the returned state (`base = dispatch(request)`), and stamps `dispatched:true` on the letter only on success (line 300).
- Injected-dispatcher probe: calling `routeLetter` with a dispatcher captured `requestSeen = {toolName:'test_forage', args:{letterId:'LETTER-0-1-1', action:'test_forage', reliability:'high'}}` and the stored letter had `dispatched:true`. So the seam is real, not a stub.
- Validation basics hold: missing letter → `NOT_FOUND`, unopened letter → `PREREQUISITE` (lines 277-280), thrown dispatcher errors → `DISPATCH_FAILED` (line 289).

## What is broken or missing for an AI agent

- **The live tool path never injects a dispatcher.** `src/farmbench/tools/registry/letters.ts#lettersToolEntries` route case at lines 104-120 calls `routeLetter(state, letterId, toolName)` at **line 107 with three arguments**. The optional fourth `dispatch` parameter is therefore always `undefined` on every production call. Grep across `src/` finds no other caller of `routeLetter`; the only injection anywhere is `tests/unit/engine/precision-p2-fixes.test.ts:235-243`, which supplies a stub that returns `withLetter` unchanged.
- **Probe confirms intent-only routing.** `manage_mail route` on opened lab letter `LETTER-0-1-1` with `toolName:'test_forage'` returned `{ok:true, code:'OK', routedTo:'test_forage', matchesRequired:true}`, but the stored letter had `routedTo:'test_forage'`, `flagged:false`, and **`dispatched:null`**. A clean re-probe (fresh session, no round-budget exhaustion) showed `ledgerUnchanged:true`, `financeUnchanged:true`, `noticesUnchanged:true`. No other tool was invoked.
- **`matchesRequired:true` is misleading.** The tool response reports that the `toolName` string equals the letter's `requiredAction`, but not that any tool ran. For `test_forage` the named tool does not even exist (Stage 3).
- **Routing to `none` is accepted.** `letterDispatchRequest` returns `null` for `toolName === 'none'` (lines 249-255), yet `routeLetter` still returns `ok:true` and stamps `routedTo:'none'`. Clean-route probe on the `supplier_flyer` produced exactly that.
- **Even a correctly injected dispatcher would fail on the lab-report request.** The captured request targets `test_forage` (unknown tool) with args `{letterId, action, reliability}` — no `lotId`, which `manage_forage test` needs. So wiring alone is insufficient; Stage 5 covers the argument/value seam.

## Fix

1. Thread a dispatcher into the tool. Extend `ToolInvocationContext` (`src/farmbench/tools/registry-types.ts`) with a bound `dispatch?: (request: LetterDispatchRequest) => ToolInvocationResult` created in `src/farmbench/runner/dispatcher.ts#invokeToolCore` near line 1308, using the same `findTool → tool.invoke(state, args, context)` path with a recursion guard for `manage_mail`. Pass `context.dispatch` as the fourth argument at `tools/registry/letters.ts:107`.
2. Make `routeLetter` fail closed: when `letterDispatchRequest` returns `null` or no dispatcher was supplied, return `{ok:false, code:'NOT_DISPATCHED'}` rather than stamping `routedTo`. Only set `routedTo` after a successful dispatch (or after an explicitly acknowledged no-op template).
3. Return `dispatched` and the downstream tool's `code`/`data` in the `manage_mail route` response so the agent can verify the effect in one call.
4. Replace the no-op stub in `tests/unit/engine/precision-p2-fixes.test.ts:235-243` with a dispatcher that calls a real registered tool and assert the downstream state mutation, so the test can no longer pass while production stays advisory.

## Evidence citations

`src/farmbench/engine/letters.ts#routeLetter:271-307`, `#letterDispatchRequest:245-264`; `src/farmbench/tools/registry/letters.ts:104-120` (call at line 107); `src/farmbench/runner/dispatcher.ts#invokeToolCore:1308-1318`; `tests/unit/engine/precision-p2-fixes.test.ts:211-247`; `--seed 1` probe fields `route`, `cleanRoute`, `injectedDispatcher`, `dispatchRequest`.
