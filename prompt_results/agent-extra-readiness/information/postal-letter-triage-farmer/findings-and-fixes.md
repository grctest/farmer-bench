# Findings and fixes — postal-letter-triage farmer

All findings are **[source-verified]** with an exact file/symbol and live-caller chain. No runtime probe was run (`bun` unavailable; live model provider not authorized). Severity ranks the impact on the stated lens: letters dispatching real, connected tools.

## F1 — HIGH: `manage_mail` generated schema cannot express the arguments its handler needs

`src/farmbench/tools/registry/letters.ts#lettersToolEntries` (`manage_mail`, order 92.1) reads `action`, `letterId`, `tool_name`/`toolName`, `count` and `flagged` (lines 86-88, 92, 131, 151-152, 163-164). None of `letterId`, `letter_id`, `toolName`, `tool_name`, `flagged`, `count` exists in `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (line 678) or any `TOOL_ARG_KEYS_BY_NAME` entry, so `fallbackArgKeysFor('manage_mail')` (line 881) yields only `['action']` plus generic id keys. `src/farmbench/tools/registry.ts#fallbackInputSchema` (line 256) emits `additionalProperties: false` (line 263) and `validationSchemaFor` (line 240) is derived from the same key sets. Live chain: `TOOL_REGISTRY` → `availableToolsForState` (`registry.ts:714`) → dispatcher `invokeToolCore` → `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`) → rejection before `manage_mail.invoke`. A native agent cannot open, flag or route a letter through the public surface.

**Fix:** add `manage_mail: ['action','letter_id','letterId','tool_name','toolName','count','flagged']` to `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts` (which also feeds `VALIDATION_ARG_KEYS` at `registry.ts:418`), or declare a hand-written `inputSchema` on the entry in `registry/letters.ts`.

## F2 — HIGH: two required actions report `dispatched: true` with zero state mutation

`src/farmbench/engine/letters.ts#LETTER_TEMPLATES` names `file_log_entry` (`records_request`, line 51) and `schedule_delivery` (`delivery_confirmation`, line 59). Live chain: `manage_mail` `route` (`registry/letters.ts:162-170`) → `routeLetter(..., letterDispatcher(state))` (`letters.ts:371-420`) → `letterDispatcher` default branch `return { state, ok: true }` (`registry/letters.ts:66`) → `routeLetter` sets `dispatched = true` (line 399) and persists `dispatched: true` (lines 409-414) → envelope publishes `dispatched: true, matchesRequired: true` (`registry/letters.ts:178-180`). No ledger entry, work order or field is touched. This is the suspected intent-only seam, still live for 2 of 5 templates.

**Fix:** make the default branch fail closed (`{ state, ok: false, code: 'UNSUPPORTED_LETTER_ACTION' }`) and add real dispatch branches mapping `file_log_entry` → `recordsToolEntries` and `schedule_delivery` → `logisticsToolEntries`.

## F3 — MEDIUM: lab-report `testedValueRfv` is disconnected from the tested value that reaches settlement

`receiveLetters` writes `testedValueRfv` (`letters.ts:249-268`) and `letterDispatchRequest` forwards it (`letters.ts:359-361`), but `letterDispatcher` reads only `action` and `lotId` (`registry/letters.ts:34-35,39-42`). `src/farmbench/engine/forage.ts#testForageLot` (line 1040) accepts no RFV and resolves the test from `lot.qualityPct` plus a fresh `forage`-stream noise draw (`forage.ts:560-567`), which revalues the inventory lot's `valueCents`/`testedRfv` (`forage.ts:568-589`). The letter's stated result can therefore disagree with the number that prices the lot.

**Fix:** pass `letter.testedValueRfv` into `testForageLot` as the published report value and persist it on `ForageTestRecord`, or remove `testedValueRfv` from the letter so it cannot be mistaken for a settled value.

## F4 — MEDIUM: union routing bypasses the registered tool/dispatcher envelope

Docs (`lat.md/information-programs.md#Physical letters and light triage`) say routing invokes the registered `consult_union_rep` tool. `letterDispatcher` instead calls `requestConsultation` directly (`registry/letters.ts:49-59`), while `consult_union_rep` is separately registered at `src/farmbench/tools/registry/consultation.ts:309`. The mutation is real but skips schema validation, idempotency and envelope normalization.

**Fix:** inject the dispatcher's `invokeTool` into `letterDispatcher` and route through the registered tool name, preserving the single mutation path.

## F5 — LOW: `Available tools:` discovery line is not in `get_observation`

The line is built in `src/farmbench/providers/prompt.ts:447`; `get_observation` returns only `buildObservation` plus `rumours` (`registry/observe.ts:309-322`). The stage-1 prompt's assumption that `get_observation` carries an `Available tools:` line is not source-true.

**Fix:** either publish a bounded `availableTools` field in `buildObservation` for tool-only agents, or document that discovery is prompt/native-schema-only.

## Passing checks (source-verified)

- `LETTER_TEMPLATES` caller chain is live: `letters.ts:22` → `receiveLetters:229` → `registry/letters.ts:139` → `TOOL_REGISTRY:140`.
- `lettersAlerts` reaches `buildObservation` via `observe-views.ts:2884`.
- `test_forage` and `consult_union_rep` dispatch real mutations with ledger consequences (`forage.ts:1066`, `consultation.ts#requestConsultation`).
- Registered mail state is validated by `src/farmbench/engine/state/invariants-extra.ts#assertLettersState` (line 1529).
