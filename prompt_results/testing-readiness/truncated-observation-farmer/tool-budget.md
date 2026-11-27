# Tool budget

**Verdict: GUARDED (200 names, enabling tools first).** `buildDayPrompt` keeps the enabling tool inside the 200-name slice when the tool is registered and available for the phase.

## Design intent

[[lat.md/providers.md#Prompt module]]: "`Available tools:` line lists at most 200 names while native tool schemas carry the complete surface"; [[lat.md/remediation-state.md#Agent observability]]: "enabling tools lead the 200-name slice." [[lat.md/tool-domains.md#Result codes]] requires rejection codes to name the enabling tool.

## Source trace (source-verified)

- `src/farmbench/providers/prompt.ts:175` `MAX_PROMPT_TOOL_NAMES = 200`; `:184-205` `EXPANSION_TOOL_NAMES` pins strategy-critical tools.
- `:253-296` `visibleToolNames(session, observation)`: starts from `availableTools(session)` minus placeholders; collects `enablingTool` from severity-sorted alerts (`:269-274`), deadlines (`:275-277`), notices (`:278-280`) and due herd care (`:281-283`); adds expansion tools and profit-opportunity tools, then the generic tail, and slices at 200 (`:295`).
- `:447` injects `Available tools: <names>.` into the prompt.
- `src/farmbench/runner/dispatcher.ts:64,493` uses `availableToolsForState` from `src/farmbench/tools/registry.ts:714` for the session's phase/state filter — the authoritative availability set the prompt slice draws from.
- `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` checks notice/deadline/opportunity/alert tool references against provider-visible registry names ([[lat.md/v6-remediation.md#Schema, observation and NAV]]).

## Observed state changes / rejection codes (source-derived)

- A buried high-severity alert's enabling tool is pushed into the front of the slice ahead of expansion and generic tools; 200 unrelated tool names cannot push it out.
- If the enabling tool is not registered or not available in the phase, `pushActionable` drops it (`:263` checks `availableSet`) — the tool then cannot be reached from the text prompt even though the alert survives.
- No state mutation or rejection code; this is prompt assembly.

## Assessment

Pass for registered, phase-available tools. The reachability caveat is recorded in [reachability.md](reachability.md).
