# 02 — Tool invocation

## Question
Does `invokeTool` return documented result codes for a blocked or locked call?

## Documented intent
Docs: `lat.md/error-model.md#Tool result codes` canonical codes; `lat.md/tools.md#Dispatcher sessions` guard order.

## Source-verified trace
`dispatcher.ts#invokeToolCore`:915+ returns `UNKNOWN_TOOL` (990-995), `PHASE_NOT_ALLOWED` (1001-1010), `LIMIT_REACHED` (976-986, 1189-1200) through `rejectedToolEnvelope`; `invokeTool`:832-840 wraps it.

## Runtime probe
Runtime-probed (`--seed 1`): three identical unknown-tool calls returned `UNKNOWN_TOOL`, `UNKNOWN_TOOL`, `LIMIT_REACHED`.

## Verdict
**WORKS** — codes match the documented taxonomy and probe.

## Finding and fix
No defect.

**Fix:**
