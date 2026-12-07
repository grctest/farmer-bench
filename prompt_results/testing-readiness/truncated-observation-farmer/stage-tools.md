# Stage: tool-name budget (200)

Whether the enabling tool for a buried critical alert stays inside the
200-name text-prompt cap.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Name cap constant | none | n/a | n/a | none | none | none | 200-name slice | none | `src/farmbench/providers/prompt.ts:210` | source-verified |
| Available names | tool registry | phase + state filter | `availableTools` | none | none | none | name list | none | `src/farmbench/runner/dispatcher.ts:1612-1636` | source-verified |
| Registry filter | tool registry | `available(state)` + prerequisite | `availableToolsForState` | none | none | none | hides gated tools | none | `src/farmbench/tools/registry.ts:747-771` | source-verified |
| Slice construction | tool names | n/a | `visibleToolNames` | none | none | none | actionable → expansion → tail | none | `src/farmbench/providers/prompt.ts:322-366` | source-verified |

## Trace

- **Intended behavior:** `lat.md/providers.md:61` says `visibleToolNames`
  enforces `MAX_PROMPT_TOOL_NAMES = 200`, "front-loading enabling tools named by
  severity-ranked alerts, deadlines, notices and due herd care before expansion
  levers and the generic tail".
- **Actual:** `visibleToolNames` builds `actionable` from alert enabling tools
  first, then deadline tools, notice tools and herd-care, then expansion tools
  from `EXPANSION_TOOL_NAMES` + profit levers, then the remaining tail; the
  final `.slice(0, maxNames)` caps at 200. Because it consumes the same
  severity-sorted alert order, a `critical` alert's enabling tool is enqueued
  after `low` alerts' tools (F46-1), so it can be pushed past 200 only if more
  than 200 higher-ranked actionable/expansion names precede it. It is still
  included whenever fewer than 200 names precede it, and native tool schemas
  remain the complete surface regardless of the text slice.
- **Registration:** the slice only contains names returned by
  `availableTools(session)`, so it cannot advertise a tool that is not live for
  the phase; placeholders are filtered (`prompt.ts:327-329`).
- **Observation:** `MAX_PROMPT_TOOL_NAMES` is a module-local `const`, not
  exported, while `lat.md/providers.md:61` links it as
  `[[...prompt.ts#MAX_PROMPT_TOOL_NAMES]]` (F46-3).

## Conclusion

Fully functional as a cap: the slice is bounded at 200 and only advertises
available, non-placeholder tools. It inherits the alert-ordering defect (F46-1)
as a prioritization risk, not a hard failure.
