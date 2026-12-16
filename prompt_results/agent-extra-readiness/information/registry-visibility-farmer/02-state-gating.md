# Stage 2 — State gating

Question: does `availableToolsForState` filter by phase and farm state without hiding callable tools?

## What works

- `src/farmbench/tools/registry.ts#availableToolsForState` starts from `toolsForPhase(phase)` (a precomputed immutable index where `'*'` tools are in every phase), then applies `isAgentAdmitted` (not placeholder, not `agentSafe: false`), each entry's `available(state)` predicate, `prerequisite` domain presence, external-labour policy for `hire_contractor`, and the `LIVESTOCK_ONLY_TOOLS` herd gate (with `sell_product` also exposed for processed/value-added inventory) (source-verified, lines 1004–1045).
- It then re-appends aliases whose canonical tool was admitted, so an alias is never listed without its target.
- Live caller: `src/farmbench/runner/dispatcher.ts` `availableToolsForSession` (line 547), shared by dispatch and prompt discovery.

## What is broken or missing

- It never hides a tool that is callable in the *declared* phase but not in the *current* interactive phase. At night, non-read-only `'*'` tools remain listed although `invokeToolCore` refuses mutations outside interactive phases (F1).

## Evidence

- Source-verified: `registry.ts` lines 1004–1045; `dispatcher.ts` lines 540–565, 1242–1262.
