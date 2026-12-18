# Stage 2 — Tool exposure

**Question:** is the consultation request registered, routed and callable from a fixed-seed `--seed 1` run?

## What works

- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` registers `manage_consultation` with `order: 92.6`, `domain: 'observe'`, `phase: 'M/A/E'`, a closed `inputSchema` (`additionalProperties: false`) and an `allOf/anyOf` requirement that ties `action: request` to `specialistId`/`topic`/`brief` while leaving `status` calls valid (`lat.md/providers.md` line 96 documents exactly this).
- `consult_union_rep` (order 92.65) is a second, directly reachable booking tool that hard-codes `specialistId='union_rep'`, `topic='labour'` and still routes through `requestConsultation` (source-verified, `registry/consultation.ts#consult_union_rep.invoke`).
- `consultationAliasToolEntries` publishes `request_consultation` as a provider-visible alias sharing the canonical schema and handler (order 92.61).
- **Registration → routing chain (source-verified):**
  - `registry/consultation.ts#consultationToolEntries` → `tools/registry.ts#orderedTools` (spread at line 149) → `#TOOL_REGISTRY` (844) → `#TOOL_BY_NAME` (908).
  - Aliases: `registry.ts#CONSULTATION_TOOL_ALIASES` + `consultationAliasToolEntries` → `#TOOL_NAME_ALIASES` (936), `#ALIAS_TOOL_ENTRIES` (948), `#ALIAS_TOOL_BY_NAME` (953), `#providerVisibleTools` (968).
  - **Dispatch:** `runner/dispatcher.ts#invokeToolCore` (1084) → `#findTool(name)` (1146) → `registry.ts#findTool` (1002) resolves `ALIAS_TOOL_BY_NAME.get(name) ?? TOOL_BY_NAME.get(resolveToolName(name))`; the phase gate (1178) and session availability gate (1297) pass because `#availableToolsForState` (1054) appends aliases whose canonical is phase-admitted; boundary validation `#validateToolArgs` (1362) then `tool.invoke(..., toolContext)` (1556) with `toolContext.seed = session.run.seed` (1543).
- **Seed plumbing:** `end_phase`/`end_day` → `runner/phase-advance.ts#advanceSessionPhase` → `engine/facade.ts#endPhase` (297) → `runTick(run.state, resolvedSystems, { seed: run.seed }, ...)` (340) → `engine/tick.ts#runTick` spreads `seed` into `TickSystemContext` (94) → `engine/systems.ts#createStandardSystems` (152, pushes `createFinanceSystem` at 205) → `finance-system.ts#createFinanceSystem.run` (138) calls `advanceConsultationNight(next, ctx.clock, ctx.seed)` (184). The nightly reply path therefore uses the same `--seed 1` value as tool calls.
- Rejections are honest codes, not silent drops: `UNKNOWN_SPECIALIST`, `VALIDATION_ERROR` (topic outside scope / health without livestock / short brief), `DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` are all returned by `requestConsultation` and surfaced by the `request` handler.

## What is broken or missing for an AI agent

- The `request_consultation` alias requires an explicit `action`/`verb` to satisfy the inherited schema (see Stage 1). Not a route failure; a provider-schema detail.
- Night is non-interactive (`dispatcher.ts` ~1243–1262 rejects mutating calls when `clock.phase === 'night'`), so a request must be booked in M/A/E. Replies still settle at Night automatically — this is intended, not a missing route.
- No runtime probe was executed; "callable" is established by static registration + dispatcher routing only.

## Evidence

- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, `#consult_union_rep`, `#consultationAliasToolEntries`.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#findTool`, `#availableToolsForState`, `#providerVisibleTools`.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `#validateToolArgs`.
- `src/farmbench/runner/phase-advance.ts#advanceSessionPhase`, `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/systems.ts#createStandardSystems`.
- `lat.md/tool-catalog.md` line 118; `lat.md/information-programs.md#Professional consultations`.
