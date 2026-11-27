# Stage 3 — Tool exposure

Are letter routing and lab-report tools registered, routed and callable under `--seed 1`?

## What works

- `lettersToolEntries` defines a single `manage_mail` entry (`order: 92.1`, domain `observe`, phase `M/A/E`) with `receive/list/open/flag/route` actions (`src/farmbench/tools/registry/letters.ts:71-201`). **[source-verified]**
- Live caller chain into the registry: `lettersToolEntries` imported at `src/farmbench/tools/registry.ts:62` and spread at line 140 into `orderedTools` → `TOOL_REGISTRY` (line 587+) → `toolsForPhase`/`availableToolsForState` (`registry.ts:714`) → dispatcher `availableToolsForSession` (`src/farmbench/runner/dispatcher.ts:491-508`). `manage_mail` has no `available`/`prerequisite` predicate, so phase/state gating does not hide it. **[source-verified]**
- `test_forage` is also a standalone registered tool (`src/farmbench/tools/registry-work-order-forage.ts:76` calls `testForageLot`), and `consult_union_rep` is separately registered in `src/farmbench/tools/registry/consultation.ts:309`. **[source-verified]**

## What is broken / missing

- Registration ≠ callability. The dispatcher validates generated tools against `validationInputSchemaFor(domain)` (`src/farmbench/tools/registry.ts:614`, `VALIDATION_ARG_KEYS` at 418-432, derived from the same fallback tables). Because `letterId`/`toolName`/`count`/`flagged` are not in those tables, native calls for `open`, `flag`, `route` or a sized `receive` are rejected as `VALIDATION_ERROR` before the handler runs. **[source-verified]**
- The `receive` action reads `context.seed` (`registry/letters.ts:88-89`, falling back to `'farmbench'`), so a fixed `--seed 1` run only produces reproducible `mail.arrival` draws if the CLI supplies `seed` in the tool invocation context; the noop driver path is provider-free and does not call `manage_mail`. **[source-verified]**

## Fix

Add the mail argument keys to `input-schema-fallbacks.ts` (both `TOOL_ARG_KEYS_BY_NAME` and hence `VALIDATION_ARG_KEYS`), and add a `--seed 1` scripted scenario that calls `manage_mail receive/open/route` through `invokeTool` to prove end-to-end reachability.
