# Stage 2 — State gating

**Question:** does `availableToolsForState` filter by phase and farm state without hiding callable tools?

## What works

- `src/farmbench/tools/registry.ts#availableToolsForState:714-733` applies `toolsForPhase(phase)` then each entry's `available(state)` predicate, `prerequisite` domain check, the `hire_contractor` rule and `LIVESTOCK_ONLY_TOOLS`. Because the two info tools carry none of these gates, they survive in every phase/state. `lat.md/tool-domains.md#Registry groups` documents this as the second filter. **[source-verified]**

## What is broken / missing

- No residual defect: gating matches what providers are shown because text discovery, native schemas and dispatcher admission all call `availableTools(session)` → `availableToolsForState`. **[source-verified]**

## How to fix

- None at this stage.
