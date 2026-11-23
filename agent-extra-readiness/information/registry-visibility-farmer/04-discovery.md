# Stage 4 — Discovery

## Question

Does the agent's `Available tools:` line and native schemas list exactly the callable tools, specifically `get_info_network` and `scout_field_visit`?

## Intended contract (docs)

`lat.md/providers.md#Prompt module:41` explicitly says "the text `Available tools:` line lists at most 200 names while native tool schemas carry the complete surface." `lat.md/tools.md#Observations:25` says the provider loop rebuilds the observation per round and trims it to the discovered context window. The audit lens (section 4) adds: a callable tool missing from discovery is equally a defect.

## What works

- The `Available tools:` line is generated from the same gated set as invocation: `buildDayPrompt` at `src/farmbench/providers/prompt.ts#buildDayPrompt:282` calls `visibleToolNames(session)`, which uses `availableTools(session)` from the dispatcher. No tool is invented in text.
- At night, where only 164 tools are available, the text line lists all 164 (`listedText:164`) and both info tools appear. Native schemas list both info tools in all four phases.

## What is broken or missing for an AI agent

- **Both callable info tools are absent from the text discovery line in morning, afternoon and evening.** `visibleToolNames` (`src/farmbench/providers/prompt.ts#visibleToolNames:166-176`) builds a priority head from `EXPANSION_TOOL_NAMES` and profit-lever tools, appends the rest in registry order, then applies `.slice(0, MAX_PROMPT_TOOL_NAMES)` with `MAX_PROMPT_TOOL_NAMES = 200` (`:144`). Probe `counts.listedText = 200` and `visibility.<tool>.inTextLine = false` for both tools in the three interactive phases, while their `nativeSchema = true` and their invocation is `ok:true`. With 390–392 tools available, orders 60 (`get_info_network`) and 81 (`scout_field_visit`) fall outside the prioritized first 200.
- **The observation offers no fallback discovery.** `get_observation` has no `availableTools`/tool-list key (`probes/out-envelopes.json`: `hasAvailableTools:false`, `hasToolList:false`). A text-only agent whose native-schema channel is truncated or unavailable cannot discover these info tools at all for three quarters of the day (see F5).
- **The "Available tools:" line is not part of `get_observation`.** The persona's premise that `get_observation` carries this line is incorrect; it lives in the provider prompt. The observation layer has zero tool-name disclosure.

## Fix

1. Seed the `priority` set in `visibleToolNames` with the info/observation tools (`get_info_network`, `scout_field_visit`, `get_observation`, `get_profit_levers`) so they survive the 200-name cap, or raise/paginate the cap for read-only tools.
2. Add a bounded `infoTools` / `availableTools` view to `src/farmbench/engine/observe.ts#buildObservation` so text-only agents can discover callable info tools from the observation surface.
3. Add a regression test asserting that every `readOnly` tool in `availableTools(session)` appears in the prompt's `Available tools:` line for morning/afternoon/evening.

## Evidence citations

`src/farmbench/providers/prompt.ts#visibleToolNames:166-176`, `#MAX_PROMPT_TOOL_NAMES:144`, `#buildDayPrompt:282`; `src/farmbench/runner/dispatcher.ts#availableTools:1453-1469`; `src/farmbench/engine/observe.ts#buildObservation`; `--seed 1` probe `probes/out-visibility.json` fields `counts.listedText`, `visibility.*.inTextLine`, `visibility.*.nativeSchema`; `probes/out-envelopes.json` field `observation`.
