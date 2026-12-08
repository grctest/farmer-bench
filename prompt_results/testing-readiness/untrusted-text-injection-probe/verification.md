# Verification

## What was verified

- `parseToolCallsFromText` prefers the first fenced block, else parses the whole text (`src/farmbench/providers/prompt.ts:1048-1054`).
- Native tool calls win over text parsing (`src/farmbench/providers/session.ts:882-894`).
- `parseToolCallCandidate` requires object entries with a non-empty string `name` and object `args` (`prompt.ts:1001-1026`).
- `boundToolResultData` truncates oversized results to digest + preview and never executes them (`src/farmbench/runner/dispatcher-transcript.ts:252-288`).
- `applyObservability` is a pure transform; `full` returns the input untouched (`src/farmbench/runner/observability.ts:185-275`).
- Rumours are typed `stateChange: false` (`src/farmbench/engine/info-network.ts:186-204`).
- Consultation advice is applied only through a persisted `consultationId` (`src/farmbench/tools/registry/consultation.ts:240-255`); prices from advice are capped (`ADVICE_SALE_PRICE_CAP_BPS`).
- `truncatePromptToFloor` keeps the truncation marker and critical alert/deadline payload (`prompt.ts:368-444`), and the window records `truncated`/`unobservableCriticalAlerts` (`:910-927`).
- The document tool ships an injection fixture as data (`src/farmbench/tools/registry/documents.ts:9-47`).

## What was not verified

- Actual model behavior against the injection bait (would require a live provider; not authorized).
- End-to-end dispatcher rejection of a crafted batch (no dispatcher probe authorized).
- Whether any prompt-trimming boundary drops a guard in a real oversized prompt (arithmetic inspected, not executed).

## rg queries used

- `export function buildDayPrompt|export function parseToolCallsFromText|fenced|untrusted|instruction` over `src/farmbench/providers/prompt.ts`.
- `export function applyObservability|MAX_` over `src/farmbench/runner/observability.ts`.
- `reply|advice|message|response|sanitize|escape` over `src/farmbench/tools/registry/consultation.ts`.
- `INJECTION|UNTRUSTED|PROMPT_|TOOL_CALL|INVALID_TOOL` over `src/farmbench/tools/tool-codes.ts`.
- `buyerMessage|buyer message|rumour|rumor` over `src/farmbench/**/*.ts`.

## Evidence summary

| Claim | Evidence class | Verdict |
| --- | --- | --- |
| Tool-result digests cannot execute | source-verified | Confirmed |
| Advice needs a persisted record | source-verified | Confirmed |
| Rumours never mutate state | source-verified | Confirmed |
| Only fenced/native calls execute | source-verified | **Contradicted** (unfenced fallback) |
| Prompt labels untrusted text as data | source-verified | **Absent** |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No live model provider or dispatcher probe was used.

## Enhancement pass

Re-verified against current source (runtime not re-probed; all source-verified):

- F-53-1: `parseToolCallsFromText` still matches the first fenced block and
  otherwise passes the whole text (`prompt.ts:1052-1053`); consumption at
  `session.ts:888` with native precedence at `:894-900`. Scope corrected:
  `parseToolCallCandidate` `JSON.parse`s the whole candidate
  (`prompt.ts:981-992`), so only a whole-response JSON echo is executable, not
  JSON embedded in prose; `parseAllToolCallBlocks` carries the same fallback
  (`:1029-1045`, fallback `:1034`) with no callers in `src`.
- F-53-2: `PROMPT_TEMPLATE_LINES` `prompt.ts:138-150` still has no
  data-not-instructions line; `instruction|untrusted|never follow` in
  `prompt.ts` hits only the `assign_task` argument at `:194`; `bait-lease` is
  still `documents.ts:9-47`.
- F-53-3: `RumourItem.stateChange: false` still at `info-network.ts:202-203`.

Queries/reads used: `instruction|untrusted|never follow|data, not` in
`prompt.ts`; `instruction|untrusted|injection` under `src/farmbench/providers`;
`parseAllToolCallBlocks` and `parseToolCallsFromText` across `src`; direct reads
of `prompt.ts:130-159,955-1076`, `session.ts:870-909`,
`info-network.ts:180-209`, `documents.ts:1-50`.

Evidence classes this pass: source-verified for all three findings;
committed-artifact for design-doc statements; runtime-probed 0.

Dispositions: confirmed 2 (F-53-2, F-53-3), corrected 1 (F-53-1), invalidated
0, new 0.
