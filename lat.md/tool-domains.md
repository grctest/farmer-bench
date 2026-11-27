# Tool domains

The tool registry is split into domain files, each declaring order, schema, availability, and handler.

Every tool is registered once and never duplicated; domain modules own their handlers. See [[tools#Tool registry]] for the assembler and [[scheduler]] for work-order tools.

## Registry groups

Domain entry arrays are spread into one canonical ordered registry.

[[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]] covers planting, spraying, and harvest, [[src/farmbench/tools/registry/markets.ts#marketsToolEntries]] covers sales, and [[src/farmbench/tools/registry/finance.ts#financeToolEntries]] covers credit and payments. [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]], [[src/farmbench/tools/registry/labor.ts#laborToolEntries]], and [[src/farmbench/tools/registry/observe.ts#observeToolEntries]] round out the common groups. [[src/farmbench/tools/registry.ts#listTools]] and [[src/farmbench/tools/registry.ts#toolsForPhase]] expose the assembled registry, [[src/farmbench/tools/registry.ts#toolAcceptsDryRun]] checks preview support, and [[src/farmbench/tools/registry.ts#TOOL_SCHEMA_VERSION]] with [[src/farmbench/tools/registry.ts#PLACEHOLDER_TOOL_NAMES]] pin schema identity and exclude placeholders.

## Dry run

Mutation tools can preview against isolated state when the domain supports it.

[[src/farmbench/tools/dry-run.ts#withDryRun]] wraps a tool and [[src/farmbench/tools/dry-run.ts#withDryRunEntries]] wraps a group. [[src/farmbench/tools/dry-run.ts#invokeDryRun]] runs the preview without touching farm state, which lets agents validate plans safely. [[src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS]] currently enables wrapping for eleven domains — machinery, labor, markets, finance, leases, field_work, livestock, apiary, storage, operations, and scheduler — injecting the `dry_run` flag into their schemas. Hand-written closed schemas in those domains declare the flag too, so dispatch validation agrees with the provider-facing schema. The read-only `observe` domain is deliberately excluded: `get_field_status` and `get_crop_guide` never accept `dry_run`, and a preview flag on them is a validation error rather than a silent no-op.

## Crop guide aliases

The crop bulletin maps observation vocabulary onto canonical machine stages without changing settlement stages.

[[src/farmbench/tools/registry/observability.ts#getCropGuide]] publishes `bulletin.stageAliasMap` with `pod fill`, `pod-fill` and `pod_fill` mapped to `grain_fill` for canola, dry bean, soybean and sunflower, alongside the human-readable `stageAliases` note; the canonical stand stage remains `grain_fill`.

## Result codes

Tool results use one canonical error vocabulary with legacy aliases.

[[src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES]] is the canonical set and [[src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES]] is the accepted union. [[src/farmbench/tools/tool-codes.ts#canonicalToolCode]] normalizes aliases, and [[src/farmbench/tools/tool-codes.ts#classifyToolError]] maps thrown errors onto stable codes. [[src/farmbench/tools/registry-types.ts#toolStatusForCode]] derives the agent-visible `ok`/`queued`/`partial`/`rejected`/`error` status from a code. [[src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES]] separates boundary codes, [[src/farmbench/tools/tool-codes.ts#LEGACY_TOOL_CODE_ALIASES]] maps old names, and [[src/farmbench/tools/tool-codes.ts#isKnownToolCode]] checks membership. [[src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES]] now also registers the cross-wave handler codes (`SOURCE_UNAVAILABLE_DROUGHT`, `ALREADY_WINTERISED`, `GRID_DOWN`, `ALREADY_INSTALLED`, `INVALID_TOPIC`, `DUPLICATE_ADVICE_REQUEST` and the other emitted literals), and [[src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES]] keeps their status `rejected` instead of a dispatcher `HARNESS_ERROR`. The final cross-wave pass also registers `SCOUT_REQUIRED`, `NO_DIGESTATE_INPUT`, `ALREADY_APPLIED`, `WEED_SEEDBANK_HIGH`, `WEED_RESISTANCE_BUILDING`, `WEED_RESISTANCE_LIMIT`, `HERBICIDE_CARRYOVER_HIGH`, `NOT_A_COVER`, `NO_WORK_EVIDENCE` and `LEASE_NOTICE_GIVEN`, so every `code:` literal and handler-code constant emitted under `tools/` resolves on the same seam.

## Work-order tools

Work-order tools expose create, activate, pause, resume, cancel, and terminate actions.

[[src/farmbench/tools/registry-work-orders.ts]] groups the shared handlers, with per-operation variants in [[src/farmbench/tools/registry-work-order-planting.ts]] and siblings. [[src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder]] keeps a proposal when activation cannot bind resources and annotates the result with `workOrderId`, `workOrderStatus` and an `enablingTool` of `activate_work_order`, so an agent can see that the work still needs scheduling instead of silently paying for an order the scheduler will never run. Label checks live in [[src/farmbench/tools/work-order-label-checks.ts]]: [[src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks]] evaluates a ticket, [[src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks]] adds zone blocks, and [[src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS]] with [[src/farmbench/tools/work-order-label-checks.ts#isBlockingLabelReason]] pins the rejection taxonomy: only `PHI`, `REI`, `PLANT_BACK` and `BUFFER` refuse a zoned or whole-field spray; rate, wind, drift, pollinator and growth-stage cuts remain advisory/priced-only rather than hard blocks.

## Schema fallbacks

During typed-schema migration, tools without hand-written schemas use closed fallback schemas.

[[src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS]] lists known argument keys and [[src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME]] narrows them per tool; [[src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema]] gives generated properties best-effort types. Entries now cover the handler argument surface of the high-traffic agent tools (water operations, automation, herd health, labor performance, land, storage), so native tool-callers can send real arguments instead of only `action`. [[src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor]] additionally merges [[src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS]] into every generated schema, so tools recorded with the old small generic key set (and tools with no entry at all) can still express species/head, inventory lot ids, quantity units, `site`, `hiveCount`, `focus`, `unit` and value-added ids. [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] enforces the dispatch schema for every generated tool, including the required-argument alternatives; the broad migration key set validates known keys while tolerating aliases that the fallback inventory has not enumerated yet. [[src/farmbench/tools/registry-types.ts#isToolAvailableInPhase]] applies phase gating to every entry. The cross-wave alias additions merge water source/well ids, certification aliases and wildlife noise keys into [[src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME]], while [[src/farmbench/tools/registry.ts#withRequiredArgs]] gives `buy_water_right`, `test_well` and `release_beneficials` required alternatives so an empty native call fails as `VALIDATION_ERROR` with a named path. The final cross-wave pass extends the same per-tool alias table to finance (`side`, `positionId`, `exercise`, `underlyingPriceCents`, `consent`, `loanId`, `rating`, `primePct`, `premiumRate`, `premiumCents`, the three RMA deadline days, filed-document booleans, down-payment/guarantee percentages), infrastructure (`assetId`/`asset_id`, `kind`), land (`parcelId`/`parcel_id`), advice (`adviceReadId`/`read_id`), community counterparties (`counterparty_id`, `neighbour_id`, `managerId`, `mode`) and perennial blocks (`training_system`, `cropLoadPct`); [[src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS]] now carries named alternatives for those mutations, and [[src/farmbench/tools/registry.ts#withDeclaredRequiredArgs]] applies them to hand-written schemas without replacing their property tables. The closed vocabulary also carries the audit-wave handler reads (`attachmentKind`, `requiredAttachmentId`, `dutyKind`, `generatedKwh`, `ticketId`) so generated schemas stay in parity with dispatch, and required-only `allOf` branches such as `thin_perennial_fruit` declare their property fragments so AJV strict mode can compile them.

## Argument normalization

Tool arguments are normalized at the invoke boundary so persisted aliases do not become validation failures.

[[src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES]] declares the snake_case-to-camelCase id aliases, and [[src/farmbench/tools/registry-types.ts#normalizeToolArgKeys]] applies them before a handler sees its arguments. This mirrors persisted vocabulary onto the live tool surface without duplicating registrations; `well_id`, `certification_id` and `noise_multiplier` are mirrored alongside the existing `source_id` family.

## Bee and apiary actions

The `manage_bees` tool dispatches more actions than its handler file name suggests, each with its own state effect.

[[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater]] and [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed]] sustain colonies, while [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat]], [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesRequeue]], [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit]], and [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesReposition]] manage health and colony structure. [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesGrade]], [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction]], [[src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage]], and [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesForage]] handle harvest and stores. [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStanding]] derives buyer standing, while `plan_move` via [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#planHiveMove]] and `stand_upkeep` via [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#manageApiaryUpkeep]] are also routed through the single tool; `extraction` with `quantityKg` mutates the lot.

## Negotiation session redaction

Negotiation sessions are projected into a public shape before any response reaches an agent.

The helper in [[src/farmbench/tools/registry/advanced-systems-negotiation.ts]] exists so hidden reservation prices stay engine-internal while the observable session fields remain inspectable. It is a pure projection over farm state and never mutates negotiation state.

### Public negotiation sessions

The projection filters sessions by id and omits every hidden reservation-price field.

[[src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions]] reads `state.negotiation?.sessions`, applies an optional `sessionId` filter and maps each session to `id`, counterparty id/kind, subject kind/id, status, opened and expires year/day, `maxRounds`, `relationshipScore`, the optional `relationshipFactor`, `offers` and `agreedPriceCents` from [[src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents]]. Reservation prices are deliberately absent from the returned shape, so an agent cannot recover a counterparty's hidden bound by listing sessions. See [[tool-catalog#Tool catalog#Info, compliance, and systems]] for where these tools are registered.

## Variable-rate application tool

The VRA tool persists approved per-zone rates and audits every applied line without settling lime.

[[src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply]] is a single `field_work` entry at order 16.6, action `variable_rate`, phase `M/A/E`. It mutates `field.prescriptions` and `field.zoneApplicationLogs` with deterministic ids so a replay of the same field/zone/product on the same day is a no-op. Rejection codes follow [[tool-domains#Result codes]].

### variable_rate_apply entry

The entry validates a bounded batch and reports per-zone outcomes before applying any mutation.

`zoneRates`, `zone_rates` or `items` must be a non-empty array or the handler returns `VALIDATION_ERROR` with `zoneRates[] is required`; more than 25 entries return `BATCH_TOO_LARGE` with `max: 25`. An unknown explicit `fieldId`/`field_id` returns `UNKNOWN_ID`. Per entry, a missing or unknown zone yields `OBS_ERRORS.zoneNotFound` from [[src/farmbench/engine/zone-observability.ts#OBS_ERRORS]]; a `lime` or `lime:*` product returns `UNSUPPORTED_PRODUCT` with a `redirect` to `apply_lime`; a missing product or a non-finite/non-positive `ratePerAcre` (or `rate_lb_ac`) returns `VALIDATION_ERROR`. Accepted entries carry the ids of matching prescriptions and a note distinguishing a planned match from an ad-hoc zone rate. If nothing is approved the state is returned unchanged with only `results` and a `summary`; otherwise the mutation pass mirrors realism zones into `managementZones` when absent, writes `applied` prescriptions with `unit: 'lb/ac'` and the clock's year/day, appends `ZoneApplicationLogEntry` lines only for non-replayed work orders, enriches successful results with `prescriptionIds`, and returns `mutated: true` plus an `applicationLog` whose work order ids are `VRA-<field>-<year>-<day>-<zone>-<product>`.

### Field zone id resolution

Zone membership is resolved across both the realism and management-zone seams.

[[src/farmbench/tools/registry/observability-variable-rate.ts#fieldZoneIds]] unions `field.zones[].id` with `field.managementZones[].id` into a deduplicated set, so a rate aimed at a realism zone is still recognised when the field only declares management zones, and vice versa.
