# Stage 1 — Orientation

Does `buildObservation` and the info reads surface the published advice sources and the enabling `get_advice` tool before any request?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| `get_advice` named as enabling tool in observation | Yes | `src/farmbench/engine/observe.ts:3073` (`enablingTool: 'get_advice'` in infoView) |
| Advice sources surfaced before a request | Yes | `src/farmbench/tools/registry/info-advice.ts:361-377` lists every `PUBLISHED_ADVICE_SOURCES` entry with accuracy, bias, cost, lag, owner hours and conflict flag on the free read |
| Active advice reads and alerts surfaced | Yes | `src/farmbench/tools/registry/info-advice.ts:405-406` |
| Subscription renewal pointer surfaced | Yes | `src/farmbench/tools/registry/info-advice.ts:407-430` |
| Owned sensors surfaced in `buildObservation` | No (Low, see NEW-01 in findings-and-fixes.md) | `src/farmbench/engine/observe.ts:3025-3074` infoView has subscriptions, advice reads and pending advice, but no sensors |

## Trace

- Tool/schema: `get_advice` is a registered `observe` tool (`src/farmbench/tools/registry/info-advice.ts:238`) with an explicit input schema accepting `source`/`sourceId`, `topic`, `signalRef`, `adviceReadId`.
- Registration/availability: `infoAdviceToolEntries` is merged into the registry at `src/farmbench/tools/registry.ts:140`.
- Observation: the free read (`sourceId` empty) returns `sources`, `adviceReads`, `alerts` and `enablingTool` (`info-advice.ts:388-433`).
- Evidence class: source-verified.

Verdict: Stage functional. The agent can discover sources and the tool before requesting.
