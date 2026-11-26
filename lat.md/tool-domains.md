# Tool domains

The tool registry is split into domain files, each declaring order, schema, availability, and handler.

Every tool is registered once and never duplicated; domain modules own their handlers. See [[tools#Tool registry]] for the assembler and [[scheduler]] for work-order tools.

## Registry groups

Domain entry arrays are spread into one canonical ordered registry.

[[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]] covers planting, spraying, and harvest, [[src/farmbench/tools/registry/markets.ts#marketsToolEntries]] covers sales, and [[src/farmbench/tools/registry/finance.ts#financeToolEntries]] covers credit and payments. [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]], [[src/farmbench/tools/registry/labor.ts#laborToolEntries]], and [[src/farmbench/tools/registry/observe.ts#observeToolEntries]] round out the common groups. [[src/farmbench/tools/registry.ts#listTools]] and [[src/farmbench/tools/registry.ts#toolsForPhase]] expose the assembled registry, [[src/farmbench/tools/registry.ts#toolAcceptsDryRun]] checks preview support, and [[src/farmbench/tools/registry.ts#TOOL_SCHEMA_VERSION]] with [[src/farmbench/tools/registry.ts#PLACEHOLDER_TOOL_NAMES]] pin schema identity and exclude placeholders.

## Dry run

Mutation tools can preview against isolated state when the domain supports it.

[[src/farmbench/tools/dry-run.ts#withDryRun]] wraps a tool and [[src/farmbench/tools/dry-run.ts#withDryRunEntries]] wraps a group. [[src/farmbench/tools/dry-run.ts#invokeDryRun]] runs the preview without touching farm state, which lets agents validate plans safely. [[src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS]] currently enables wrapping for eleven domains — machinery, labor, markets, finance, leases, field_work, livestock, apiary, storage, operations, and scheduler — injecting the `dry_run` flag into their schemas. Hand-written closed schemas in those domains declare the flag too, so dispatch validation agrees with the provider-facing schema.

## Result codes

Tool results use one canonical error vocabulary with legacy aliases.

[[src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES]] is the canonical set and [[src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES]] is the accepted union. [[src/farmbench/tools/tool-codes.ts#canonicalToolCode]] normalizes aliases, and [[src/farmbench/tools/tool-codes.ts#classifyToolError]] maps thrown errors onto stable codes. [[src/farmbench/tools/registry-types.ts#toolStatusForCode]] derives the agent-visible `ok`/`queued`/`partial`/`rejected`/`error` status from a code. [[src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES]] separates boundary codes, [[src/farmbench/tools/tool-codes.ts#LEGACY_TOOL_CODE_ALIASES]] maps old names, and [[src/farmbench/tools/tool-codes.ts#isKnownToolCode]] checks membership.

## Work-order tools

Work-order tools expose create, activate, pause, resume, cancel, and terminate actions.

[[src/farmbench/tools/registry-work-orders.ts]] groups the shared handlers, with per-operation variants in [[src/farmbench/tools/registry-work-order-planting.ts]] and siblings. [[src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder]] keeps a proposal when activation cannot bind resources and annotates the result with `workOrderId`, `workOrderStatus` and an `enablingTool` of `activate_work_order`, so an agent can see that the work still needs scheduling instead of silently paying for an order the scheduler will never run. Label checks live in [[src/farmbench/tools/work-order-label-checks.ts]]: [[src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks]] evaluates a ticket, [[src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks]] adds zone blocks, and [[src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS]] with [[src/farmbench/tools/work-order-label-checks.ts#isBlockingLabelReason]] pins the rejection taxonomy: only `PHI`, `REI`, `PLANT_BACK` and `BUFFER` refuse a zoned or whole-field spray; rate, wind, drift, pollinator and growth-stage cuts remain advisory/priced-only rather than hard blocks.

## Schema fallbacks

During typed-schema migration, tools without hand-written schemas use closed fallback schemas.

[[src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS]] lists known argument keys and [[src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME]] narrows them per tool; [[src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema]] gives generated properties best-effort types. Entries now cover the handler argument surface of the high-traffic agent tools (water operations, automation, herd health, labor performance, land, storage), so native tool-callers can send real arguments instead of only `action`. [[src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor]] additionally merges [[src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS]] into every generated schema, so tools recorded with the old small generic key set (and tools with no entry at all) can still express species/head, inventory lot ids, quantity units, `site`, `hiveCount`, `focus`, `unit` and value-added ids. [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] enforces the dispatch schema for every generated tool, including the required-argument alternatives; the broad migration key set validates known keys while tolerating aliases that the fallback inventory has not enumerated yet. [[src/farmbench/tools/registry-types.ts#isToolAvailableInPhase]] applies phase gating to every entry.

## Argument normalization

Tool arguments are normalized at the invoke boundary so persisted aliases do not become validation failures.

[[src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES]] declares the snake_case-to-camelCase id aliases, and [[src/farmbench/tools/registry-types.ts#normalizeToolArgKeys]] applies them before a handler sees its arguments. This mirrors persisted vocabulary onto the live tool surface without duplicating registrations.

## Bee and apiary actions

The `manage_bees` tool dispatches more actions than its handler file name suggests, each with its own state effect.

[[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater]] and [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed]] sustain colonies, while [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat]], [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesRequeue]], [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit]], and [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesReposition]] manage health and colony structure. [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesGrade]], [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction]], [[src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage]], and [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesForage]] handle harvest and stores. [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStanding]] derives buyer standing, while `plan_move` via [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#planHiveMove]] and `stand_upkeep` via [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#manageApiaryUpkeep]] are also routed through the single tool; `extraction` with `quantityKg` mutates the lot.
