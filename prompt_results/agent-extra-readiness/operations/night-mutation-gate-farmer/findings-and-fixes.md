# Findings and fixes

Severity-ranked, source-verified on this tree. No runtime probes were executed (source-only batch), so every finding cites a file/symbol pair and its live-caller chain instead of an observed dispatcher result.

Counts: Critical 0 · High 0 · Medium 1 · Low 4.

- [FB-02-01 - Dry-run previews are refused at Night (Medium)](#fb-02-01)
- [FB-02-02 - Night tool list advertises mutations the gate rejects (Low)](#fb-02-02)
- [FB-02-03 - Night guidance is only rendered in the Evening prompt (Low)](#fb-02-03)
- [FB-02-04 - Alias-only tool names are published but unreachable through the dispatcher (Low)](#fb-02-04)
- [FB-02-05 - A standard fixed-seed year produces no evidence for the Night gate (Low)](#fb-02-05)

## FB-02-01

**Dry-run previews are refused at Night.** Medium.

- Where: `src/farmbench/runner/dispatcher.ts#invokeToolCore` Night gate (`:1164-1184`); `src/farmbench/tools/dry-run.ts#withDryRun`/`#invokeDryRun` (`:30-76`); `src/farmbench/tools/registry-types.ts#isReadOnlyTool` (`:121-133`); `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`/`#toolAcceptsDryRun` (`:218-236`).
- Live-caller chain: provider -> `invokeTool` -> `invokeToolInternal` -> `invokeToolCore` -> Night gate -> (never reached) `tool.invoke` -> `withDryRun` -> `invokeDryRun`.
- Why it is a defect: the lens and `lat.md/simulation.md#Phase clock` expect dry-run previews to survive Night because they run on cloned state. The gate classifies by `readOnly`, and the dry-run wrapper does not change it, so `buy_machine({dry_run: true})` returns `PHASE_NOT_ALLOWED`. The only dry-run special case, `advance_one_day` (`:1305-1317`), is itself unavailable at Night (`M/A/E`, `src/farmbench/tools/registry/labor.ts:879-892`). `invokeDryRun` is proven side-effect free (returns the original state), so allowing it would not weaken the gate.
- Fix: in `invokeToolCore`, compute `previewOnly = asRecord(args)['dry_run'] === true && tool.acceptsDryRun === true` and allow it past the Night gate; keep the reflection filter if desired. Alternatively correct the doc and the lens, and update `tests/unit/agent-readiness-wave-h.test.ts:222-247` to match the chosen contract.
- Evidence status: source-verified; not re-probed.

## FB-02-02

**Night tool list advertises mutations the gate rejects.** Low.

- Where: `src/farmbench/runner/dispatcher.ts#availableTools` (`:1632-1656`) and `#invokeToolCore` Night gate (`:1164-1184`); `src/farmbench/tools/registry.ts#availableToolsForState`/`#toolsForPhase` (`:930-984`).
- Live-caller chain: `envelope`/`providerToolsForSession` -> `availableTools(session)` -> `availableToolsForSession` -> `availableToolsForState(state, 'night')` -> all `'*'`-phase tools (including mutating ones).
- Why it is a defect: the agent is told a mutation tool is available at Night, then the gate refuses it. For an unattended agent this is a guaranteed dead end that burns context and can lock the call after three identical failures (`:1250-1266`).
- Fix: filter the Night list with the gate predicate (`isReadOnlyTool(tool) || name === 'end_phase' || name === 'end_day'`), or annotate each entry with its Night block reason.
- Evidence status: source-verified; not re-probed.

## FB-02-03

**Night guidance is only rendered in the Evening prompt.** Low.

- Where: `src/farmbench/providers/prompt.ts:632-637` (guarded by `clock.phase === 'evening'`); header at `:622`.
- Live-caller chain: `runProviderDay` -> `buildDayPrompt` -> conditional line.
- Why it is a defect: the only time an agent is prompted at Night is a forced/resumed Night session, and exactly then the "Night is passive ... commit before end_phase" guidance is absent. The agent sees `phase night` but not what resolves in Night or why mutations are refused.
- Fix: render the advisory for `evening` or `night` (or move it into the phase-window metadata and render whenever `interactive === false`).
- Evidence status: source-verified; not re-probed.

## FB-02-04

**Alias-only tool names are published but unreachable through the dispatcher.** Low.

- Where: `src/farmbench/tools/registry.ts#exportToolSchemas` (`:1052-1067`), `#ENV_ALIAS_TOOLS`/`#findTool` (`:865-907`), `#availableToolsForState` (`:955-984`); `src/farmbench/providers/prompt.ts#providerToolsForSession` (`:1062-1082`); `src/farmbench/runner/dispatcher.ts:1219-1248`.
- Live-caller chain: `findTool(alias)` resolves the alias, but `invokeToolCore`'s availability check consults `availableTools`, which only contains `TOOL_REGISTRY` names - so an alias call is rejected before dispatch, and providers never see the alias because `providerToolsForSession` filters `exportToolSchemas` by `availableTools`.
- Why it is a defect: a published alias mapping has no live session caller (the prompt's "published helper with no caller" rule). It is also the reason aliases cannot bypass the Night gate.
- Fix: either register the aliases in the phase index/available set, or stop exporting alias schemas and document them as direct-engine-only. Keep the `readOnly: false` discipline for paid `get_*` reads (`get_advice`, `src/farmbench/tools/registry/info-advice.ts:238-244`).
- Evidence status: source-verified; not re-probed.

## FB-02-05

**A standard fixed-seed year produces no evidence for the Night gate.** Low.

- Where: `src/farmbench/providers/session.ts#runProviderDay` (`:1159-1171`); `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase` (`:244-255`); transcript recording `src/farmbench/runner/dispatcher.ts:962-992`.
- Live-caller chain: the evening `end_phase` advances Night -> Morning in one call, the day loop breaks on the day change, and the agent is never prompted in Night - so no Night call, no Night rejection, no transcript evidence in a standard year.
- Why it is a defect: the gate is structural and correct, but the benchmark's own evidence (transcript/manifest) cannot show it held; only forced/resumed Night sessions and unit tests exercise it (`tests/unit/agent-readiness-wave-h.test.ts:222-247`, `tests/unit/runner/dispatcher-tool-matrix.test.ts:176-190`).
- Fix: record per-attempt counters (calls/rejections by phase and code) in the manifest and add a forced-Night validity smoke attempt, or document that the gate is structural and not exercised by a standard year.
- Evidence status: source-verified; not re-probed.
