# Findings and fixes — postal-letter-triage farmer

Re-run against current `src/`. All findings **[source-verified]** with an exact file/symbol and live-caller chain. No `[runtime-probed]` evidence: `bun` is unavailable and no live model provider is authorized. Severity ranks impact on the lens "letters dispatch real, connected tools".

## F1 — HIGH: two required actions report `dispatched: true` with zero state mutation (residual)

`src/farmbench/engine/letters.ts#LETTER_TEMPLATES:47-62` sets `records_request.requiredAction = 'file_log_entry'` and `delivery_confirmation.requiredAction = 'schedule_delivery'`. Live chain: `manage_mail.route` (`src/farmbench/tools/registry/letters.ts:176-184`) → `routeLetter` (`letters.ts:371-414`) → `letterDispatcher` default branch `return { state, ok: true }` (`registry/letters.ts:66`) → `dispatched = true` (`letters.ts:399,413`) → envelope `dispatched: true, matchesRequired: true` (`registry/letters.ts:185-197`). No ledger entry, work order or field is touched. **[source-verified]**

**Fix:** make the default branch fail closed (`{ state, ok: false, code: 'UNSUPPORTED_LETTER_ACTION' }`) and add real branches in `letterDispatcher`: `file_log_entry` → `recordsToolEntries`, `schedule_delivery` → `logisticsToolEntries`.

## F2 — MEDIUM: posted lab value is disconnected from the tested value that settles (residual)

`receiveLetters` writes `testedValueRfv` (`letters.ts:255`) and `letterDispatchRequest` forwards it (`letters.ts:359-361`), but `letterDispatcher` reads only `action` and `lotId` (`registry/letters.ts:34-35,39-42`) and calls `testForageLot(state, lotId, clock)` with no RFV. `src/farmbench/engine/forage.ts#testForageLot` resolves from `lot.qualityPct` plus a fresh `forage`-stream noise draw and revalues the lot. The letter's stated result can disagree with the priced value. **[source-verified]**

**Fix:** pass `letter.testedValueRfv` into `testForageLot` and persist it on the test record, or drop `testedValueRfv` from the letter schema.

## F3 — MEDIUM: union routing bypasses the registered tool envelope (residual)

`lat.md/information-programs.md#Physical letters and light triage` says routing invokes the registered `consult_union_rep` tool. `letterDispatcher` instead calls `requestConsultation` directly (`registry/letters.ts:3,49-59`), while `consult_union_rep` is separately registered in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`. The mutation is real but skips validation, idempotency and envelope normalization. **[source-verified]**

**Fix:** inject the dispatcher's `invokeTool` into `letterDispatcher` and route by registered tool name, preserving a single mutation path.

## F4 — LOW: `Available tools:` is prompt-only, not in `get_observation` (residual)

The line is built in `src/farmbench/providers/prompt.ts:447`; `src/farmbench/tools/registry/observe.ts#get_observation:306-323` returns only `buildObservation` plus `rumours`. A tool-only agent cannot discover `manage_mail` from observations. **[source-verified]**

**Fix:** publish a bounded `availableTools` field from `buildObservation`/`availableTools(session)`, or document that discovery is prompt/native-schema only.

## Now-fixed items (verified against current source)

- **Prior F1 HIGH — `manage_mail` schema could not express its arguments: FIXED.** `registry/letters.ts:79-92` now declares a hand-written `inputSchema` covering `action`, `verb`, `letterId`, `letter_id`, `toolName`, `tool_name`, `count`, `flagged`; `input-schema-fallbacks.json#tools.manage_mail` mirrors it. The closed-schema `VALIDATION_ERROR` seam is gone. **[source-verified]**
- **Prior "no live caller" suspicion on `LETTER_TEMPLATES`: REJECTED** — live chain confirmed (Templates stage). **[source-verified]**

## Passing checks

- `lettersAlerts` reaches `buildObservation` (`src/farmbench/engine/observe-views.ts`), and `assertLettersState` validates the seam. **[source-verified]**
- `test_forage` and `consult_union_rep` branches return `ok:false` + `code` on engine rejection — no false success. **[source-verified]**
