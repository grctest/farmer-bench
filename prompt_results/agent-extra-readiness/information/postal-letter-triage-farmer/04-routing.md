# Stage 4 — Routing

Does `routeLetter` dispatch the required tool or merely record an intent notice?

## What works

- `routeLetter` (`src/farmbench/engine/letters.ts:371-420`) accepts an injected `LetterActionDispatcher`; when `letterDispatchRequest` matches (`toolName === letter.requiredAction`, `letters.ts:340-364`) it calls the dispatcher, keeps the returned state, and sets `dispatched: true` only when `outcome.ok` (lines 384-400, 409-414). This is a real mutation path, not just a notice. **[source-verified]**
- Live caller chain: `manage_mail` `route` case (`src/farmbench/tools/registry/letters.ts:162-170`) → `routeLetter(..., letterDispatcher(state))`. **[source-verified]**
- `letterDispatcher` (`registry/letters.ts:37-68`) handles two actions with real engine calls: `test_forage` → `testForageLot(state, lotId, state.clock)` (line 42), `consult_union_rep` → `requestConsultation(state, 'union_rep', 'labour', brief, clock, letterId)` (lines 50-59). Both propagate `ok`/`code` and return the original state on failure. **[source-verified]**
- `union_notice` routing reaches a paid, freshness-checked consultation whose reply later feeds `unionRepLabourAdvice`/`unionRepLabourBlock` (`src/farmbench/engine/consultation.ts:1065,1107`; consumer at `src/farmbench/tools/registry/labor-payroll.ts:51`). **[source-verified]**

## What is broken / missing

- **False success on unimplemented actions.** `letterDispatcher`'s default branch is `return { state, ok: true }` (`registry/letters.ts:66`). `LETTER_TEMPLATES` declares `file_log_entry` (`records_request`) and `schedule_delivery` (`delivery_confirmation`) as required actions; their dispatch requests match, so `routeLetter` marks the letter `dispatched: true`, returns `ok: true`, and the `manage_mail` response publishes `dispatched: true` and `matchesRequired: true` — with **zero state mutation**. This is an intent notice disguised as a dispatch. **[source-verified]**
- `union_notice` routing calls the engine helper directly rather than the registered `consult_union_rep` tool (`registry/consultation.ts:309`), bypassing the dispatcher's validation/idempotency envelope even though docs describe routing to a registered tool. **[source-verified]**
- A mismatched `toolName` still returns `ok: true` with `dispatched` absent/false and `matchesRequired: false` (`letters.ts:381-384` leaves `request === null`; response at `registry/letters.ts:171-183`). That is honest conduct reporting, but an agent could treat the envelope `OK` as completion. **[source-verified]**

## Fix

Replace the default branch in `letterDispatcher` with `{ state, ok: false, code: 'UNSUPPORTED_LETTER_ACTION' }`, and register handlers for `file_log_entry` and `schedule_delivery` (or retire those templates' required actions). Route through `invokeTool` for unification instead of calling `requestConsultation` directly.
