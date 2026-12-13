# Stage 2 - Declared surface

Question: enumerate `providerVisibleTools()` and `exportToolSchemas()` as the real declared/exposed lists.

## What works

`providerVisibleTools()` (`src/farmbench/tools/registry.ts:986`) returns the provider-facing `ToolDefinition` list (placeholders gated out), and `exportToolSchemas()` (`registry.ts:1052`) returns the exported JSON schemas. Both are the actual runtime surfaces - the same ones the dispatcher exposes - and both are consumed:

- evidence collection: `collectAutomatedValidityEvidence` passes `providerVisibleTools().map(t => t.name)` as `declaredTools` and `exportToolSchemas().map(s => s.name)` as `exposedTools` (`src/farmbench/validity/evidence.ts:452-455`);
- production verifier: `createProductionVerifiers` does the same (`src/farmbench/validity/production-verifiers.ts:82-92`).

No hard-coded list stands in for the live surface.

## What is broken

Nothing.

## Fix

None.

Runtime: not re-probed; the lists were not executed.
