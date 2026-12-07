# Stage 4 — Tool exposure

Are rumour reads and event attendance registered, routed and callable from the public surface?

## Evidence matrix

| Tool | Registered | Evidence |
| --- | --- | --- |
| `get_observation` (rumours) | Yes | `src/farmbench/tools/registry/observe.ts:320-356` |
| `attend_event` | Yes | `src/farmbench/tools/registry/info-events.ts:27-88`, merged via `info-economy.ts:1362` |
| `get_advice` (reads flags/fidelity) | Yes | `src/farmbench/tools/registry/info-advice.ts:234-804`, merged at `tools/registry.ts:140` |

## Trace

- Tool/schema: `attend_event` takes `eventId`/`event`/`event_id` (`info-events.ts:35`).
- Registration/availability: registry `tools/registry.ts:140-142`.
- Handler: `attendEvent` engine call `info-events.ts:57`, fees at `:66`, flags at `:71-79`.
- Scheduler/Night caller: none needed; direct tool.
- Persisted state: `knowledgeFlags` persisted via `withInfo` (`info-events.ts:76-79`).
- Evidence class: source-verified.

Verdict: Stage functional.
