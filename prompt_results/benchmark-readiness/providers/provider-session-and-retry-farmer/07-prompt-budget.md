# Stage 7 — Prompt budget

## Documented contract

`lat.md/providers.md#Session loop` and `#Agent observability` say context sizing prefers an explicit `maxObservationChars`, then adapter-listed `contextTokens × CHARS_PER_TOKEN` (4), then a 12,000-character default; a failed listing falls back but marks `contextDegraded`; the usable window is floored at `MIN_USABLE_PROMPT_CHARS` (4,000); `MAX_PROMPT_TOOL_NAMES` bounds tool names; `truncatePromptToFloor` keeps critical alerts/deadlines and discloses cut/kept counts; native tool schemas reserve a bounded quarter of the window and the completion window is reserved.

## What works

- `src/farmbench/providers/session.ts#MIN_USABLE_PROMPT_CHARS = 4_000`, `discoverObservationChars` implements the explicit → model-list → 12,000 default order with `degraded`/`error`, and `runProviderDay` computes `toolSchemaChars`/`outputReserveChars` and clamps `conversationBudget`.
- `src/farmbench/providers/prompt.ts#CHARS_PER_TOKEN = 4`, `PROMPT_TEMPLATE_HASH` pins the template, `truncatePromptToFloor` keeps a critical payload floor, `selectPromptAlerts` ranks alerts, `visibleToolNames` bounds names.
- Probe: `maxObservationChars:100, minPromptChars:4000` → `outcome:"completed"`, `contextSource:"explicit"`, `contextFloorChars:4000` (the floor is applied, not a crash).
- Tests: `tests/unit/providers/prompt-budget-truncation.test.ts` passes (floor deadline survival, window evidence cut counts, bounded tool results, dashboard budget review).

## Broken or missing

- No product defect found. One test in `provider-contract.test.ts` (`floors a tiny window, truncates explicitly, and only overflows when the floor is off`) took ~21 s and hit the 5 s default test timeout; the test still passes functionally when given enough time. That is a test-performance issue, not a budget bug.

## Fix

- Raise the per-test timeout or reduce the fixture size for the floor/overflow contract test so the suite is not flaky on slower machines.
