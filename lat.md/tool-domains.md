# Tool domains

The tool registry is split into domain files, each declaring order, schema, availability, and handler.

Every tool is registered once and never duplicated; domain modules own their handlers. See [[tools#Tool registry]] for the assembler and [[scheduler]] for work-order tools.

## Registry groups

Domain entry arrays are spread into one canonical ordered registry.

[[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]] covers planting, spraying, and harvest, [[src/farmbench/tools/registry/markets.ts#marketsToolEntries]] covers sales, and [[src/farmbench/tools/registry/finance.ts#financeToolEntries]] covers credit and payments. [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]], [[src/farmbench/tools/registry/labor.ts#laborToolEntries]], and [[src/farmbench/tools/registry/observe.ts#observeToolEntries]] round out the common groups.

## Dry run

Mutation tools can preview against isolated state when the domain supports it.

[[src/farmbench/tools/dry-run.ts#withDryRun]] wraps a tool and [[src/farmbench/tools/dry-run.ts#withDryRunEntries]] wraps a group. [[src/farmbench/tools/dry-run.ts#invokeDryRun]] runs the preview without touching farm state, which lets agents validate plans safely.

## Result codes

Tool results use one canonical error vocabulary with legacy aliases.

[[src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES]] is the canonical set and [[src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES]] is the accepted union. [[src/farmbench/tools/tool-codes.ts#canonicalToolCode]] normalizes aliases, and [[src/farmbench/tools/tool-codes.ts#classifyToolError]] maps thrown errors onto stable codes.

## Work-order tools

Work-order tools expose create, activate, pause, resume, cancel, and terminate actions.

[[src/farmbench/tools/registry-work-orders.ts]] groups the shared handlers, with per-operation variants in [[src/farmbench/tools/registry-work-order-planting.ts]] and siblings. Label checks live in [[src/farmbench/tools/work-order-label-checks.ts]].

## Schema fallbacks

During typed-schema migration, tools without hand-written schemas use closed fallback schemas.

[[src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS]] lists known argument keys and [[src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME]] narrows them per tool. [[src/farmbench/tools/registry-types.ts#isToolAvailableInPhase]] applies phase gating to every entry.
