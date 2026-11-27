# Stage 3 — Tool exposure

## Question

Are the letter-routing tool and the tool named by each required action registered, routed, and callable under `--seed 1`?

## Intended contract (docs)

`lat.md/information-programs.md#Physical letters and light triage` (line 49) states "The `manage_mail` tool dispatches receive, list, open, flag and route actions." `lat.md/tool-domains.md#Registry groups` (lines 7–11) says every tool is registered once and domain arrays are spread into one canonical ordered registry; `#Result codes` (lines 19–23) defines the code vocabulary; `#Schema fallbacks` (lines 31–35) promises handler arguments are expressible. `lat.md/tools.md#Tool registry` (lines 7–11) describes `findTool`/`availableToolsForState`/`providerVisibleTools`.

## What works

- `manage_mail` is registered exactly once with `order: 92.1`, `domain:'observe'`, `phase:'M/A/E'`, and no `available` predicate (`src/farmbench/tools/registry/letters.ts#lettersToolEntries:22-31`). Probe registry introspection found it among 403 tools with `hasAvailable:false`, so it is callable in all three interactive phases.
- All five actions are reachable through the dispatcher: `receive` → `ok:true` with arrivals, `list` → `OK`, `open` → `OK`, `flag` → `OK`, `route` → `OK`. This is a real public-surface path (`createRun → createSession → invokeTool`), not an engine-level bypass.
- Schema exposure holds: `input-schema-fallbacks.json` gives `manage_mail` the keys `action`, `count`, `letterId`/`letter_id`, `flagged`, `toolName`/`tool_name`. The dispatcher's `normalizeToolArgKeys` (`registry-types.ts#TOOL_ARG_ALIASES`) maps the snake_case aliases before the handler sees them.
- `context.seed` is supplied by `invokeToolCore` at `src/farmbench/runner/dispatcher.ts:1314`, so `receive` draws on the run seed rather than `'farmbench'` — probe arrivals are deterministic for seed 1 (`LETTER-0-1-0..4`).
- Two required actions are genuinely callable: `invokeTool('file_log_entry', {action:'file_log_entry'})` → `OK`; `invokeTool('schedule_delivery', ...)` → `VALIDATION_ERROR` with `bushels:0`, i.e. the tool exists and validates arguments rather than returning `UNKNOWN_TOOL`.

## What is broken or missing for an AI agent

- **No lab-report or letter-action tool exists beyond `manage_mail`.** Probe filtering all 403 tool names for `lab|report|mail|letter|forage|consult` returned no `test_forage`, no `submit_lab_report`, and no `consult_union_rep`. Stage 3 of the prompt asks whether "the letter and lab-report tools" are exposed; only the former is, and the lab-report submission surface is absent.
- **`test_forage` is `UNKNOWN_TOOL`.** `invokeTool(session,'test_forage',{action:'test_forage'})` → `{ok:false, code:'UNKNOWN_TOOL', data:{name:'test_forage'}}`. The real path is `manage_forage action=test` (`tools/registry-work-order-forage.ts:68-78`), which requires `lotId`.
- **`consult_union_rep` is `UNKNOWN_TOOL`.** The unionNotice letter's action cannot be dispatched by name. `SPECIALISTS` does contain `union_rep`, so `manage_consultation` is the real target — but the template does not name it.
- **Phase and availability are not advertised for the route target.** `routeLetter` accepts any non-empty string (`letters.ts:280`) and never checks `findTool`, so an agent can route to a tool that is unregistered, unavailable in the current phase, or gated by a missing prerequisite without any rejection. Stage 4/5 expand on the consequences.

## Fix

1. Add a `submit_lab_report` read/mutation tool (or expose `manage_forage action=test` as the named action) in `src/farmbench/tools/registry/letters.ts` / `registry-work-order-forage.ts` and register it through `TOOL_REGISTRY`.
2. Change `LETTER_TEMPLATES` to name registered tools (`manage_forage`, `manage_consultation`) or add an alias resolver in `letterDispatchRequest` that maps `test_forage → manage_forage{action:'test',lotId}` and `consult_union_rep → manage_consultation{action:'request',specialistId:'union_rep'}`.
3. In `manage_mail route`, reject `toolName` values that fail `findTool` with `UNKNOWN_TOOL` and values that fail `isToolAvailableInPhase` with `PHASE_NOT_ALLOWED`, before stamping `routedTo`.

## Evidence citations

`src/farmbench/tools/registry/letters.ts#lettersToolEntries:22-127`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`#findTool`/`#availableToolsForState`; `src/farmbench/tools/registry-work-order-forage.ts:68-78`; `src/farmbench/runner/dispatcher.ts:1314`; `src/farmbench/tools/input-schema-fallbacks.json`; `--seed 1` probe fields `toolCount`, `mailTool`, `requiredActionToolExists`, `call_test_forage`, `call_consult_union_rep`, `call_file_log_entry`, `call_schedule_delivery`.
