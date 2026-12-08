# Gate 10 — Repeatable and economical

**Verdict: partial.**

A second run reproduces the disclosure deterministically, but agent mistakes can be scored as harness faults and duplicates can distort the slice.

| Field | Trace |
|---|---|
| Public tool/action and schema | all tools; `get_observation` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | seeded ranking/truncation; `src/farmbench/tools/tool-codes.ts#classifyToolError` |
| Scheduler/Night caller | `buildDayPrompt` |
| Persisted state | deterministic observation from state |
| Observation/alert | same state → same ranking |
| Recovery action | n/a |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/tools/tool-codes.ts#classifyToolError` |
| Evidence class | source-verified |

## Finding O10-1 (Medium)

`classifyToolError` maps any unexpected `RangeError`/`TypeError` escaping a handler
to `HARNESS_ERROR` with `harness: true`. Engine helpers frequently throw
`RangeError` for out-of-range numeric input. If a tool passes agent-supplied
numbers into such a helper without a boundary `ToolInputError` check, the agent's
well-formed-but-invalid call is scored as a harness fault and the attempt may
abort instead of returning a retryable `rejected`. Enhancement pass: a concrete
unguarded handler is now confirmed - `field-work.ts:136-168`
(`soilTestConditionsArg`) throws raw `TypeError` for agent-controlled
`samplingConditions` (see O2 in `findings-and-fixes.md`).

## Finding O10-2 (Low)

`validateRegisteredToolReferenceStrict` has no callers; observation paths rely on
the legacy `validateRegisteredToolReference` plus boot-time
`assertRegisteredToolsInstalled` (`dispatcher.ts:384`, `registry.ts:667`). The
fail-closed behaviour is correct today because the assert runs at boot, but the
strict variant is helper-only.
