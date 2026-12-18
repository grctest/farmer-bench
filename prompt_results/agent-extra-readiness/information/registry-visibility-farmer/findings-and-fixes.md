# Findings and fixes

Severity-ranked. All findings are **source-verified** in this checkout; no tests and no fixed-seed dispatcher probe were run (operator constraint), so every finding cites a `file#symbol` pair with its live-caller chain rather than a runtime observation. The suspected seam is **partially confirmed**: an advertised info mutation (`scout_field_visit`) is uncallable at night, but the standard provider loop masks this with a zero-round night; no callable-but-undiscoverable info tool was found.

---

## F1 — MEDIUM (top of lens): night advertises non-callable info mutations (`scout_field_visit`)

- **Where / caller chain**
  - Declaration: `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (line 628, `phase: '*'`, paid mutation, not read-only).
  - State gate: `src/farmbench/tools/registry.ts#availableToolsForState` (line 1054) admits `phase: '*'` at night via `toolsForPhase` (line 1037) ← `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` (line 152).
  - Discovery: `src/farmbench/runner/dispatcher.ts#availableToolsForSession` (line 545) returns the phase set unchanged for `phase !== 'reflection'` (line 548) ← `dispatcher.ts#availableTools` (line 1719) ← `src/farmbench/providers/prompt.ts#visibleToolNames` (line 321, text `Available tools:` line at 644) and `prompt.ts#providerToolsForSession` (line 1070) ← `src/farmbench/providers/session.ts#runProviderDay` (line 763).
  - Invoke rejection: `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line 1084) night gate at lines 1242-1262 uses `rejectionRead = isReadOnlyTool(tool)` (line 1194; `registry-types.ts#isReadOnlyTool`, line 131) and `isInteractivePhase(clockPhase)`; with `PHASE_WINDOWS` night `maxRounds = 0`, a non-read-only `'*'` tool gets `PHASE_NOT_ALLOWED` ("night is non-interactive"). Same class includes `get_advice` (explicit `readOnly: false`) and `attend_event`.
- **Why it matters:** discovery and dispatch are different authorities at night. The agent-facing list includes a tool that returns a rejection if called. Masked in the standard AI loop because night has zero rounds (`session.ts:596, 776`) and the evening prompt says night is passive (`prompt.ts:639-642`), but observable via `availableTools()`, `farmbench play --tools`, and any direct/`invokeDirectTool` caller that trusts the advertised list.
- **Exact fix:** in `src/farmbench/runner/dispatcher.ts#availableToolsForSession` (line 545), when `!isInteractivePhase(session.run.state.clock.phase)` and `phase !== 'reflection'`, filter the admitted set to `isReadOnlyTool(tool)` plus `end_phase`/`end_day`/`reflect`, mirroring the `invokeToolCore` guard. Defense in depth: narrow `scout_field_visit` (`info-economy.ts:631`) and other non-read-only `'*'` mutations to `'M/A/E'`.

## F2 — LOW: `canonicalToolCode` is a result-code normalizer, not a tool-name resolver

- **Where / caller chain:** `src/farmbench/tools/tool-codes.ts#canonicalToolCode` (line 980) maps legacy *result codes* through `LEGACY_TOOL_CODE_ALIASES`; sole live caller is `src/farmbench/runner/dispatcher.ts#envelope` (line 714) ← `invokeToolCore` result assembly (lines 1698-1712). Tool-name aliases actually resolve via `src/farmbench/tools/registry.ts#resolveToolName` (line 943) ← `findTool` (line 1002) ← `invokeToolCore` (line 1146) and `availableToolsForState` alias filter (line 1085), sourced from `TOOL_NAME_ALIASES` (line 936). Neither named info tool has an alias, so dispatch is correct; only the audit expectation/name is wrong.
- **Fix:** document that name aliases resolve via `resolveToolName`/`findTool`, not `canonicalToolCode`; optionally rename to `canonicalToolResultCode` with a compatibility alias.

## F3 — LOW: text `Available tools:` line is capped below the callable set

- **Where / caller chain:** `src/farmbench/providers/prompt.ts#visibleToolNames` (line 321) ends with `.slice(0, maxNames)` (line 370) using `MAX_PROMPT_TOOL_NAMES = 200` (line 217); emitted at `prompt.ts#buildDayPrompt` line 644. `src/farmbench/providers/prompt.ts#providerToolsForSession` (line 1070) exports the full available surface via `exportToolSchemas()`. A static count of tool-name declarations across `registry.ts`, `registry/`, `livestock/` is 517, so the text line cannot list every callable tool. Both named info tools survive because `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (line 221) front-loads them at `prompt.ts:358`.
- **Fix:** for text-only channels, page the list or emit a compact secondary index (name + one-line action); add a gate that fails when the text slice omits a callable tool.

## F4 — LOW: no committed phase/state discovery-parity artifact; boundary check is self-referential

- **Where / caller chain:** `src/farmbench/validity/capabilities.ts#measureLiveToolBoundary` (line 309) compares `providerVisibleTools()` names to `exportToolSchemas()` names, but `src/farmbench/tools/registry.ts#exportToolSchemas` (line 1157) is itself projected from `providerVisibleTools()` (line 1171), so the equality is effectively tautological and says nothing about phase/state availability. Callers: `validity/evidence.ts:488`, `validity/capabilities.ts:251,313`, `validity/production-verifiers.ts:113`. The only cross-surface comparison is `src/farmbench/runner/play.ts#playPromptParityReport` (line 301) ← `src/farmbench/cli/commands/play.ts:137` (`--parity`), which is advisory (exit 0) and compares the uncapped play list to the 200-name prompt slice, not the callable set.
- **Fix:** extend/add a helper that, for representative phases and states, compares `availableToolsForState(state, phase)` and both discovery projections against the set `invokeToolCore` would admit; wire into validity evidence with a failing result on divergence. Make `--parity` fail closed.

## F5 — LOW: external-labor gating differs between discovery and dispatch

- **Where / caller chain:** `src/farmbench/tools/registry.ts#availableToolsForState` hides only `hire_contractor` when `externalLaborAllowed(state)` is false (lines 1071-1073; `src/farmbench/engine/labour-management.ts#externalLaborAllowed`, line 148). `src/farmbench/runner/dispatcher.ts#invokeToolCore` blocks all five names in `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` (line 94: `hire_worker`, `hire_contractor`, `cancel_contractor_booking`, `assign_task`, `delegate_work_order`) at lines 1195-1207. With `runConfig.allowExternalLabor === false` (dashboard-configurable), four tools are advertised but rejected with `EXTERNAL_LABOR_DISABLED`. Not an info tool and not enabled by default in a standard AI run, but the same authority divergence as F1.
- **Fix:** in `availableToolsForState`, filter by `EXTERNAL_LABOR_GATED_TOOLS.has(tool.name)` instead of a single hardcoded name.

## F6 — LOW: `get_observation` carries no `Available tools:` line

- **Where / caller chain:** `src/farmbench/tools/registry/observe.ts#get_observation` (line 316-361) returns `buildObservation(state, ...)` data plus evidence/rumours; no tool-name list. `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` injects transcript/observability but no tool list (grep-verified). The `Available tools:` line exists only in `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 644). The persona's "get_observation's Available tools: line" is a conflation; a text-only agent that inspects `get_observation` alone gets enabling-tool hints on alerts, not a full tool index.
- **Fix:** either inject a bounded `availableTools` field into the `get_observation` payload from `availableTools(session)`, or correct the prompt persona/docs to reference the provider prompt line.

---

## Resolved since prior audit

The prior report in this folder (historical lead only) recorded F1–F4. Re-checking current source:

- **F1 (night mutations advertised): NOT resolved.** `dispatcher.ts#availableToolsForSession` still returns non-reflection tools unchanged (line 548); `invokeToolCore` night gate unchanged (lines 1242-1262); `scout_field_visit` still `phase: '*'` (`info-economy.ts:631`).
- **F2 (`canonicalToolCode` not a name resolver): NOT resolved, correctly classified.** Sole caller remains `dispatcher.ts#envelope:714`; name aliases resolve via `resolveToolName`/`findTool`.
- **F3 (200-name cap): NOT resolved.** `MAX_PROMPT_TOOL_NAMES = 200` still slices the text line; info-domain front-loading still present.
- **F4 (two authorities): NOT resolved.** `measureLiveToolBoundary` still self-referential; no new phase/state parity artifact found.
- Independently, a duplicate `nonPlaceholderTools` declaration was removed in an earlier pass (noted in a separate gameplay-UX report), but the helper still has no live production or test caller in this checkout — it remains a minor dead-surface item under F4's remediation.
- **No new runtime probe** was performed, so nothing here is claimed as `runtime-probed`; all resolutions are static-source verdicts.
