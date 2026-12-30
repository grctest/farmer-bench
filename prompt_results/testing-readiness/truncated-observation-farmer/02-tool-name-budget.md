# 02 — Tool-name budget

## Scope

`buildDayPrompt` must keep the enabling tool inside the 200-name cap, and the enabled surface must agree with `availableToolsForState`.

## Design intent

- `lat.md/providers.md#Agent observability` — `visibleToolNames` enforces `MAX_PROMPT_TOOL_NAMES = 200`, front-loading enabling tools named by severity-ranked alerts, deadlines, notices and due herd care before expansion levers and the generic tail.
- Code: `src/farmbench/providers/prompt.ts#visibleToolNames`; `src/farmbench/tools/registry.ts#availableToolsForState`.

## Observed behaviour (`runtime-probed`, seed 1)

- `availableTools(session)` = 520 tools for the noisy seed-1 state.
- The flooded prompt's `Available tools:` line has 200 names and ends with `(+320 more in native schemas)`.
- Ordering leads with enabling tools: the first names are `manage_fish_pond`, `manage_livestock`, `record_farm_plan`, `repair_machine`, `get_nutrient_status`, …
- `manage_livestock`, `manage_fish_pond` and `repair_machine` are all inside the 200-name slice.
- Every alert's enabling tool for plain tool ids is inside the slice.

## Finding

One alert emits the composite hint `manage_poultry action=register` (`src/farmbench/engine/poultry.ts`). `visibleToolNames` tests `availableSet.has(name)` against the full string, which never matches a registered tool name, so `manage_poultry` is never promoted as an actionable tool. In the flooded prompt this reference is the only alert enabling tool **not** in the 200-name slice:

```json
"alertEnablingToolsMissingFromSlice": ["manage_poultry action=register"]
```

`manage_poultry` is still present in the baseline 200-name slice purely by position in the tail, and it remains in native tool schemas, but under a saturated slice it can fall off the text prompt. The embedded-action normaliser (`src/farmbench/engine/enabling-tool-integrity.ts#parseToolReference`) exists but is not applied by `visibleToolNames`.

## State changes, rejection codes, score effects

None. `availableTools(session)` is filtered by `availableToolsForState` (phase, admission, state gates); no state was mutated and no scoring path was touched.

## Verdict

**Pass with caveat.** The 200-name cap is enforced and the remedy for every plain-id critical alert leads the slice; the embedded-action hint form is not elevated to the real tool name.

