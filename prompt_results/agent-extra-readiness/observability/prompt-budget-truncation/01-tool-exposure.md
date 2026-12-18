# Stage 1 - Tool exposure

## What this stage must prove

An agent playing a season can see and call the observation tool and every enabling tool a
decision record names. The contract is in
[`lat.md/tools.md#Observations`](../../../../lat.md/tools.md) and
[`lat.md/tools.md#Tool registry`](../../../../lat.md/tools.md): `TOOL_REGISTRY` is the
immutable superset, `availableToolsForState` narrows by phase and farm state,
`providerVisibleTools` hides gated placeholders, and `invokeTool`/`invokeBatch` is the only
mutation path.

## What works

- One registry is assembled and sorted once: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`,
  with `#TOOL_BY_NAME` frozen and duplicate-registration fatal at module load
  (`lat.md/tools.md#Tool registry`).
- Provider admission is real: `src/farmbench/tools/registry.ts#providerVisibleTools`
  filters with `isAgentAdmitted`, and `#installRegisteredToolNames(providerVisibleTools())`
  (registry.ts:973) is what lets `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`
  reject a phantom enabling tool. `#assertRegisteredToolsInstalled` fails closed if the
  install is skipped.
- Per-round routing is live in `src/farmbench/providers/session.ts#runProviderDay`
  (session.ts:757-763, 944-960): `availableTools(session)` is read each round and
  `providerToolsForSession` builds the native schema list that is passed to the adapter.
  `src/farmbench/runner/dispatcher.ts#availableTools` (dispatcher.ts:1719-1747) caches by
  state identity and phase, with a re-check hash under `FARMBENCH_VERIFY_CACHE=1`.
- The observation tool is phase `'*'`: `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  registers `get_observation` at order 0, and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`
  adds the read-only status views. A read is callable in every phase, including reflection.
- The scripted runner uses the same dispatcher path by default:
  `src/farmbench/runner/scripted.ts#ScriptedExecutionPath` defaults to `dispatcher`, so
  `runScriptedFarmYears` exercises `invokeTool` guards rather than bare handlers
  (`lat.md/runner-scripts.md#Scripted farm driver`).
- Enabling-tool aliases resolve before display:
  `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` and
  `#resolveEnablingTool` are applied by `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`
  (observe-alerts.ts:4567-4581).

## What is broken or missing for an AI agent

1. **The text tool line is capped at 200 of 517 registered tools** (`PBT-09`).
   `src/farmbench/providers/prompt.ts#MAX_PROMPT_TOOL_NAMES` is 200 (prompt.ts:217) and
   `#visibleToolNames` slices at prompt.ts:370. The committed schema manifest
   (`docs/reference/tools.json`) publishes `toolCount: 517`; measuring the committed shards
   under `docs/reference/tools/`, a 200-name slice renders to 3,878 characters and all 517
   to 10,051. Native schemas carry the rest, but the default protocol in
   `src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_LINES` is text (`Reply with fenced
   JSON`), so a text-only model cannot discover a tool that fell past the slice. The
   prioritised set is only alert/deadline/notice enabling tools, `#EXPANSION_TOOL_NAMES`
   (prompt.ts:236-268), information-domain tools and profit levers; `plant_field`,
   `harvest_field`, `sell_spot` and most registry mutations are prioritised only through
   registry order.
2. **Native schema payload is never checked against the context window** (`PBT-10`).
   `providerToolsForSession` is always called (session.ts:761-763) and the schemas are
   always sent (session.ts:944-960), but `toolSchemaChars` is only counted when
   `discovered.source` is neither `default` nor a `fallback:` source
   (session.ts:764-769). Approximating the `exportToolSchemas` payload from the committed
   manifest gives about 1,556,000 characters (about 389k tokens) for all 517 tools, and
   about 431,000 characters even for the `'*'` subset alone. A model with a 32k-token
   context cannot receive that request, yet the window accounting reports no overflow on
   the default path.
3. **The deterministic adapters advertise no context window** (`PBT-11`).
   `src/farmbench/season/cli.ts` constructs `MockProvider` and `ScriptedProvider` with
   `contextTokens: 0` (season/cli.ts:647-655). `src/farmbench/providers/session.ts#discoverObservationChars`
   treats `contextTokens <= 0` as `fallback:invalid-context` (session.ts:377-385), so a
   deterministic season always runs marked `contextDegraded` on the 12,000-char default.
   The shipped scripted step is `() => ({ calls: [] })` (season/cli.ts:653), so the
   deterministic path cannot drive a busy day without a custom script.
4. **`compareToolSchemaParity` is exported with no caller outside its module**
   (`PBT-16`). `src/farmbench/providers/session.ts#compareToolSchemaParity`
   (session.ts:1412-1456) is not called by the season, CLI or validity paths; only
   `#comparePromptParity` has a live consumer
   (`src/farmbench/validity/disclosure.ts#promptParityGate`, disclosure.ts:165).

## How to fix

- Give `#visibleToolNames` a larger, budget-scaled cap and add `CORE_TOOL_ARGUMENTS` keys
  (prompt.ts:159-211) to the priority set, or publish a `toolsOmitted` count in
  `PromptWindow` so the loss is observable (`PBT-09`).
- Always count `JSON.stringify(tools).length` (cache it per session phase), subtract it
  before computing `maxPromptChars`, and add a preflight error when
  `toolSchemaChars + MIN_USABLE_PROMPT_CHARS` exceeds the advertised context (`PBT-10`).
- Advertise a real deterministic context for `MockProvider`/`ScriptedProvider` and ship a
  busy-day script fixture so the budget path is exercisable without a live model
  (`PBT-11`).
- Wire `compareToolSchemaParity` into the V12 disclosure evidence or remove it
  (`PBT-16`).

## Evidence

Source-verified: registry.ts:968-973; session.ts:757-769, 944-960; dispatcher.ts:1719-1747;
prompt.ts:217, 236-268, 321-371; season/cli.ts:647-655. Committed-artifact measurement:
`docs/reference/tools.json` (`toolCount: 517`) and the name/schema lengths computed from
`docs/reference/tools/*.json`. No runtime probe was run; per the runner brief this audit is
static.
