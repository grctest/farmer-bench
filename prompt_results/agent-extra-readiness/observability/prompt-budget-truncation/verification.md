# Verification - prompt-budget-truncation farmer

## Environment and mode

- Workspace: `/workspace/farmer-bench` only.
- Batch rules: `prompt_results/_rerun/RULES.md` - source-only audit, no
  dispatcher probes, no ScriptedProvider/MockProvider run, no live model, no
  full test suite, no edits outside the target folder.
- Runtime behavior: **not re-probed**. No busy late-season day was executed.
- Mount health: no Input/output error (EIO) encountered; no path skipped.

## What was verified (source reads)

| claim | method | result |
|---|---|---|
| Observe/enabling tools registered | `registry/observe.ts:312-320`; `registry.ts:134`; `enabling-tool-integrity.ts:151-168` | verified |
| Budget discovery precedence and degraded flags | `providers/session.ts:276-350,442-447,576` | verified (PB-07) |
| Prompt assembly renders alerts/deadlines/tool line before trimming | `providers/prompt.ts:494-665` | verified |
| Overflow detection and context_overflow handling | `prompt.ts:666-672,866-873,917`; `session.ts:665-701` | verified |
| Trim-step order | `prompt.ts:693-867` | verified (PB-01, PB-02) |
| Deadline never trimmed by the chain | `prompt.ts:693-867` | verified |
| Floor payload keeps nearest deadlines and tools | `prompt.ts:375-490` | verified; forced deadline ordering (PB-05) |
| Enabling tools stable across trimming | `prompt.ts:326-373,639-643` | verified (PB-06) |
| `transcript.json` writer | repo-wide search of `src/` | **none** (PB-03) |
| Critical preview bounded structurally | `dispatcher-transcript.ts:253-288`; `limits.ts:25,28` | **char-sliced** (PB-04) |

## What was not verified

- A scripted `--seed 1` season, a busy-day overflow, and the resulting
  `transcript.json` were not produced (no run authorized). The deadline/enabling
  survival claims are reasoned from the trim and floor code, not observed.
- Whether `ScriptedProvider`/`MockProvider` can drive a genuinely overflowing
  day was not executed.

## Queries used (scoped to the workspace)

- `buildDayPrompt|trimSteps|trimmedSections|truncatePromptToFloor|visibleToolNames`
- `MAX_PROMPT_ALERTS|MAX_PROMPT_DEADLINE_ALERT_FLOOR|MAX_PROMPT_TOOL_NAMES`
- `discoverObservationChars|MIN_USABLE_PROMPT_CHARS|contextDegraded`
- `boundToolResultData|MAX_CRITICAL_RESULT_PREVIEW_CHARS|MAX_TRANSCRIPT_ENTRIES`
- `transcript.json|ScriptedProvider|MockProvider`
