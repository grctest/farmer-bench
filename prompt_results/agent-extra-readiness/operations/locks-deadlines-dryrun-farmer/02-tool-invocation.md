# 02 — Tool invocation

## Question
Does `invokeTool` return documented result codes for a blocked or locked call?

## Documented intent
`lat.md/error-model.md#Tool result codes`: canonical codes including `UNKNOWN_TOOL`, `PHASE_NOT_ALLOWED`, `LIMIT_REACHED`.

## Source-verified trace
`src/farmbench/runner/dispatcher.ts#invokeTool:835-848` wraps `#invokeToolInternal:860+`/`#invokeToolCore:918+`, which emit `UNKNOWN_TOOL` (`:993-1000`), `PHASE_NOT_ALLOWED` (`:1003-1013`, `:1006`), `LIMIT_REACHED` (`:976-990`, `:1189-1200`) via `rejectedToolEnvelope`. `EXTERNAL_LABOR_DISABLED` at `:1024-1031`.

## Runtime probe
**runtime-probed:** `--seed 1`, three identical unknown-tool calls → `UNKNOWN_TOOL`, `UNKNOWN_TOOL`, `LIMIT_REACHED`; third result carried `lockedUntilPhase:'next phase'`.

## Verdict
**WORKS** — codes match the documented taxonomy.

## Fix
None.

**Evidence:** source-verified (`dispatcher.ts#invokeTool`, `#invokeToolCore`) + runtime-probed.
