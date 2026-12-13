# Stage 2 - Rhythm enabling

Question: does `enableMarketRhythm` exist as a tool action, and is rhythm state on in a default `--seed 1` run?

## Verdict

Fully functional. `manage_markets action=enable` is a public action, and every provider session stamps the rhythm seam at creation, so an agent run has it on by default. Raw engine and scripted runs stay off until enabled.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Tool action | `tools/registry/market-rhythm.ts:64-69` (`enable` -> `enableMarketRhythm(state)`) | source-verified | Pass |
| Engine function | `market-rhythm.ts#enableMarketRhythm` (183-192) stamps `{appliedReports: []}` once | source-verified | Pass |
| Session default | `runner/dispatcher.ts#createSession` line 403 stamps it; line 396-402 records `marketRhythmEnabledBy` (`preexisting`/`createSession`) and `entryPath` as session metadata outside `FarmState` | source-verified | Pass (agent runs) |
| Raw run default | `createRun` does not stamp it; `advanceMarketRhythmNight` is a no-op without the seam (`market-rhythm.ts:200`) | source-verified | Off by default (documented) |
| Idempotent | `enableMarketRhythm` returns the same state when the seam exists (184) | source-verified | Pass |
| Status read | `marketRhythmStatus` reads presence, never a default assumption (152-157) | source-verified | Pass |

## Trace

The named suspect - "rhythm state is optional and off by default" - is only half true. A raw `createRun` state has no seam and loses the report effect, but the provider/agent path goes through `createSession`, which stamps the seam before any tool runs and records how it was enabled. An agent therefore starts with rhythm enabled, and can also opt in explicitly through `manage_markets action=enable`; scripted or direct engine runs need that call. Because the flag lives in `extendedSystems.marketRhythm` and is canonically omitted when absent, legacy runs keep their hashes.

## Findings

None at this stage.
