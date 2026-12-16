# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: mutation tools declared phase `*` are advertised at night but cannot be invoked

- Where: `src/farmbench/runner/dispatcher.ts#availableTools` (line 1719) → `availableToolsForSession` (line 547) → `src/farmbench/tools/registry.ts#availableToolsForState` filters by declared phase only; `invokeToolCore` additionally rejects non-read-only calls outside an interactive phase (`dispatcher.ts` lines 1242–1262) and night's round budget is zero (`PHASE_WINDOWS`), so the call fails with `PHASE_NOT_ALLOWED`/`ROUND_BUDGET_EXHAUSTED`.
- Affected tools: `get_advice` (`src/farmbench/tools/registry/info-advice.ts`, phase `*`, `readOnly: false`), `attend_event` (`info-events.ts`, phase `*`, mutation), `scout_field_visit` (`info-economy.ts`, phase `*`, mutation).
- Why it matters: the agent is told it can call them and cannot; the prompt list is not the callable set.
- Fix: in `availableToolsForSession`, when `!isInteractivePhase(session.run.state.clock.phase)` and the phase is not `reflection`, return only read-only tools plus `end_phase`/`end_day`/`reflect`, mirroring the invoke guard; or narrow the declared phases of those tools.

## F2 — LOW: `canonicalToolCode` is not a tool-name alias resolver

- Where: `src/farmbench/tools/tool-codes.ts#canonicalToolCode`; sole caller `src/farmbench/runner/dispatcher.ts` line 714.
- Fix: none required for the code; document that name aliases resolve through `src/farmbench/tools/registry.ts#resolveToolName`, so audits do not mistake code normalization for name normalization.

## F3 — LOW: the text `Available tools:` line is capped below the callable set

- Where: `src/farmbench/providers/prompt.ts#visibleToolNames` enforces `MAX_PROMPT_TOOL_NAMES = 200`; native schemas carry the full surface. Info tools are front-loaded via `INFORMATION_DOMAIN_TOOL_NAMES`.
- Why it matters: a text-only caller (no native tool channel) cannot discover tools past the cap; the specific info tools survive, but "lists exactly the callable tools" is false.
- Fix: for text-only channels, emit a compact secondary index (name + one-line action) or page the list; keep the info-domain front-loading.

## F4 — LOW: provider-visible and state-available sets are different authorities

- Where: `providerVisibleTools` (`registry.ts` line 918) is not phase/state aware, while `availableToolsForState` is. Both are called "the tool set" in various docs.
- Fix: name them distinctly in docs (`declared agent-safe tools` vs `available this session`) and use the latter for any "can the agent call it" claim.

## Suspected seam verdict

The suspected seam (advertised-but-uncallable info tool) is **confirmed for night-phase mutations** (F1); the callable-but-undiscoverable direction was not found: discovery and dispatch share `availableToolsForState`, and aliases are re-appended only when their target is admitted.
