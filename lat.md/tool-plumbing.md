# Tool plumbing

Livestock handlers, work-order variants, system tool groups, and provider discovery complete the tool layer.

These files hold the handler bodies behind the registry entries described in [[tool-catalog]]. See [[tool-domains#Result codes]] for shared status semantics.

A handler is invoked only as `ToolDefinition.invoke(state, args, context)` from `[[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]`, and returns `{ state, code, data }`; the dispatcher commits the replacement state after its guard chain. Most handlers here are validators and gatekeepers around engine settlement helpers, so money, inventory and NAV stay owned by the engine rather than by the tool layer. Cross-link [[tools#Agent tools#Tool registry]] for assembly and [[tools#Agent tools#Dispatcher sessions]] for who calls these functions.

## Livestock tools

Livestock, husbandry, follow-up, depth, parasites, sales, bees, and apiary handlers cover animal actions.

[[src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock]] and [[src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry]] handle core care. [[src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth]] and [[src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups]] cover detail work, while [[src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions]] handles parasites.

`[[src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS]]` advertises 24 action strings, but dispatch is layered rather than flat: `inspect` with no `herdId` returns all herds, `processor_queue` and `trim` short-circuit to dedicated helpers, sheep-only aliases are rewritten, and feed/water/shear accept cohort scoping before the handler table runs. The remaining actions are handed to the lower layers, which is why the advertised enum is wider than the small shared handler table: `manageLivestockDepth` owns growth, reserves, genetics, auction and processor delivery, while the follow-up and husbandry layers own disease/depopulation and breeding/health respectively. A deadstock sale uses [[src/farmbench/tools/livestock/registry-livestock.ts#DEADSTOCK_REJECTION_CODE]], which resolves to the registered `DEADSTOCK_NOT_SALEABLE`; the cull path in [[src/farmbench/tools/registry/animal-care.ts#animalCareEntries]] forwards that engine gate code directly, so both outlets keep the same explicit rejection. See [[tool-plumbing#Tool plumbing#Livestock action tables]] for the hand-off order.

## Livestock sales and processing

Sales and processor queues connect animals to markets and plants.

[[src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct]] sells products and [[src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct]] resolves species. [[src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue]] manages processing capacity.

The mapping is engine-authoritative: `[[src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct]]` picks the herd species whose welfare prices a product, and `[[src/farmbench/tools/livestock/registry-livestock-sales.ts#NON_ANIMAL_LIVESTOCK_PRODUCTS]]` exempts `honey_extracted` (drawn from colonies, not head). Processed inventory carries [[src/farmbench/engine/livestock-value.ts#processedLotProvenance]] so a later catalog sale cannot remove its live head twice; verified young-stock premium moves from the herd to the lot and is consumed with the sold quantity by [[src/farmbench/engine/livestock-value.ts#weanedPremiumCentsFromLot]]. `[[src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS]]` lists the eight price keys a catalog sale ignores, and a caller-declared honey grade may only lower the state-derived grade, never upgrade it. On the auction path, `[[src/farmbench/tools/livestock/registry-livestock-depth.ts#AUCTION_RESERVE_FRACTION]]` (0.85 of book value) and `AUCTION_SHRINK_PCT` (2.5) are engine-owned while caller bid/reserve/commission/shrink values are echoed as ignored; `manageProcessorQueue` defaults `horizonDays` to 7 and ignores supplied capacity numbers. On the buying side, `[[src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock]]` applies the per-species `HERD_CAPACITY_CAPS`; every purchased head adds a three-day feed and water reserve, with feed charged at nominal value and booked to inventory rather than minted as an unpriced asset.

A processor-channel sale removes live head only when the sold product matches that species' cull product; other livestock-product sales cannot silently cull a herd. The head-removal path runs through [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] before pickup, inventory, or cash settlement, preserving standstill, quarantine, withdrawal, clinical-sickness, deadstock, and traceability safeguards. `send_to_processing` remains the dedicated carcass-delivery path. Scheduled product pickups carry the current crop-year index across day-365 rollover through [[src/farmbench/engine/livestock-processing.ts#processorPickupFromSale]], so [[src/farmbench/engine/market-system.ts#settleDueProcessing]] and the Night pickup outcome operate on the same due date.

## Bees and apiary

Bee placement, feeding, watering, contracts, harvest, and upkeep are separate handlers.

[[src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees]] routes bee actions, with [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace]] and [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed]] covering placement and feed. [[src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts]] and [[src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney]] cover contracting and harvest. [[src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries]] registers `manage_bees`; [[src/farmbench/tools/livestock/bees.ts#beesToolEntries]] registers the treatment guard.

`[[src/farmbench/tools/livestock/bees.ts#beesToolEntries]]` registers `get_bee_treatment_guard` at order 41, while `[[src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries]]` registers `manage_bees` at order 82. `[[src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees]]` wraps the core router with `[[src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount]]`, so the ten actions in `DIRECT_CHARGE_CHORE_ACTIONS` charge labour directly and record a per-phase `choreCount`/`choreCapacityBound` against `[[src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP]]` (8) without creating a scheduler order. `establish` is catalog-gated by `max_colonies` and `hive_value_cents`, books a debit `apiary`/credit `cash` ledger pair and allocates a deterministic colony id with a high-water mark. `[[src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney]]` requires the evening phase and excludes colonies rented out for pollination, while `[[src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked]]` is the shared hold that every spot, neighbour and contract honey outlet calls before cash or inventory moves.

## Apiary upkeep

Hive briefings, seam upserts, and stand plans keep apiary state consistent.

[[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing]] parses briefings, [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#upsertApiarySeam]] writes seams, and [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#requireStandPlan]] requires a plan. [[src/farmbench/tools/livestock/index.ts]] re-exports the group.

`[[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing]]` validates the field id, the `siteKind` against `HIVE_SITE_KINDS` and stand identifiers of 1–64 characters before any seam is written; `[[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#upsertApiarySeam]]` patches by colony id and trims `apiarySeams` to the newest 40 entries. `[[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#requireStandPlan]]` blocks only colonies reserved for paid pollination, returning `STAND_PLAN_REQUIRED` with `enablingTool: manage_bees` and `argument: standPlanId`; routine stock-route siting is flagged rather than refused. `planHiveMove` consumes the move plan, and `[[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#withHiveMoveStressNotice]]` appends a `HIVE_MOVE_STRESS` notice only when an unbriefed move actually costs colony health. `[[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#manageApiaryUpkeep]]` also reports carryover storage economics, defaulting unsold honey to 650 cents/lb when no price is supplied.

## Work-order variants

Per-operation work-order tools keep planting, harvest, lime, termination, activation, and zones separate.

[[src/farmbench/tools/registry-work-order-activation.ts]], [[src/farmbench/tools/registry-work-order-harvest.ts]], [[src/farmbench/tools/registry-work-order-lime.ts]], and [[src/farmbench/tools/registry-work-order-zones.ts]] hold their handlers, while [[src/farmbench/tools/registry-work-orders.ts]] wires the shared group and owns the zoned-terminate builder so the hub/split import stays one-directional.

The split leaves own `createPlantingWorkOrder`, `createHarvestWorkOrder`, `createLimeWorkOrder` and the zone-request resolvers, while the hub keeps `[[src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder]]` and the private zoned fan-out builder; leaves import hub primitives, never the reverse. On a zoned field, termination fans out per zone with a mixed-field notice instead of refusing a whole-field verb, while a `standard` field with no `zones` key keeps the legacy path. `[[src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder]]` binds chargeable work immediately when `requireRunnable` is set, but leaves harvest/terminate as proposals with an `activate_work_order` hint so the agent can see the work still needs scheduling. `[[src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder]]` re-derives `capacityResources` from state and checks machine/implement capabilities against the operation, so a proposal only becomes runnable when capable equipment is actually free.

[[src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder]] validates a requested variety before selecting the zoned or legacy planting path, and [[src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder]] carries its ID, yield factor, and maturity target into the zoned planting effect.

## System tool groups

Clock, foundation, information economy, events, records, land auctions, machinery configuration, logistics, manure, and operations each register their own tools.

[[src/farmbench/tools/registry/clock.ts#clockToolEntries]] and [[src/farmbench/tools/registry/foundation.ts#foundationToolEntries]] cover time and placeholders. [[src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries]] and [[src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries]] cover information markets and events, with record tools in [[src/farmbench/tools/registry/info-records.ts]]. [[src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries]] and [[src/farmbench/tools/registry/manure.ts#manureToolEntries]] cover land and manure.

`[[src/farmbench/tools/registry/foundation.ts#foundationToolEntries]]` maps its `PLACEHOLDER_TOOLS` table through `invokeE2` to live engine readers; despite the name, none of these entries is marked `placeholder: true`, so they are provider-visible and paginated reads such as `get_herd_status` cap detail at 25 rows per call. The clock group is special: `[[src/farmbench/tools/registry/clock.ts#clockToolEntries]]` publishes `end_phase` (78), `end_day` (79) and `reflect` (80, phase `R`); the handler validates `wake_in_days` as an integer 1–30 and returns only a preview, while `[[src/farmbench/runner/dispatcher.ts#invokeToolCore]]` owns the actual transition and clamps multi-day sleeps to the attempt horizon. This keeps time advancement inside the dispatcher's round-budget accounting.

## Machinery and operations tools

Machinery configuration, logistics, and operations tools manage fleets and workloads.

[[src/farmbench/tools/registry/machinery-configure.ts]] and [[src/farmbench/tools/registry/machinery-logistics.ts]] cover fleet setup and movement, while [[src/farmbench/tools/registry/operations.ts#operationsToolEntries]] covers operational commands. [[src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries]] manages ditch/culvert assets, [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] files event-linked aid, and [[src/farmbench/tools/registry/operations.ts#operationsToolEntries]] records succession plans (`plan_succession` at order 59.9, default estate cost 250,000 cents, which explicitly does not transfer land or end the run) and `settle_owner_lifecycle` at 59.95, which requires `confirm: true` and a named successor to retire the owner or report death, then posts a matching notice. [[src/farmbench/providers/cli.ts#runModelsCli]] exposes provider discovery and preflight to operators.

Machinery configuration and logistics are separate registries rather than aliases of `machineryToolEntries`, so fleet setup and movement can be gated independently of normal field work. The infrastructure and disaster-aid entries above are likewise separate from the core operations commands, which keeps event-linked bookkeeping out of routine command dispatch. The two succession entries show why boundary validation matters (see [[tool-domains#Tool domains#Argument normalization]]): a plan is advisory bookkeeping, while `settle_owner_lifecycle` demands `confirm: true` before it mutates `ownerLifecycle` and potentially ends the run.

## Livestock action tables

Core, husbandry, and follow-up livestock handlers dispatch through explicit action tables.

[[src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock]] keeps herd lookup and scoping, then dispatches feed/collect/water/sell through a handler table. [[src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry]] and [[src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups]] do the same for breeding/health and follow-up actions, preserving every action alias.

Layers communicate by returning `null` to hand control down, which is why the advertised `[[src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS]]` enum is wider than the small `LIVESTOCK_ACTION_HANDLERS` table: feed/collect/milk_screen/water/sell are claimed first, then follow-ups, husbandry and depth. `inspect`, `processor_queue` and `trim` are handled before herd lookup fails, and the sheep aliases `famacha_score`→`fec_test` and `scrapie_tag`→`tag_id` are rejected with `VALIDATION_ERROR` for other species. A successful `scrapie_tag` call also persists the supplied `animalTag` in a finish wrapper, so one action can touch both the shared handler result and an animal-level field. `feed`, `water` and `shear` accept optional `cohortId`/`animalIds`/`tag` scoping through `[[src/farmbench/engine/livestock-cohorts.ts#parseAnimalScope]]`, so a batch action never silently touches animals the caller did not name.

## Grid observability tool

The grid tool exposes live grid geometry and persisted snapshot truth without ever dumping the full raster to an agent.

It lives in the `observe` domain as a read-only entry with phase `'*'`, so it is available in every phase and is deliberately excluded from dry-run wrapping (see [[tool-domains#Dry run]]). The handler pulls live values from the spatial grid and rollup cache, and overlays the persisted snapshot only when a run store is attached through [[src/farmbench/tools/registry/grid.ts#GridToolContext]]. `[[src/farmbench/tools/registry/grid.ts#gridToolEntries]]` is the only grid entry (order 1.7); each row exposes `gridRef` geometry (`cellM`, `widthCells`, `heightCells`, `chunkCells`) rather than raster bytes, so the cap of 25 rows bounds both payload and work. `liveGridSummary` returns `null`, not an error, when `gridWorld`, `seed` or `rollupCache` is absent, letting direct or legacy callers still get geometry. The 25-row cap and geometry-only rows keep an agent from reconstructing the full raster through paging.

### Live grid summary

The live summary turns a field's grid reference and zones into bounded cell, checksum and moisture values.

[[src/farmbench/tools/registry/grid.ts#liveGridSummary]] returns `null` unless the invocation context carries `gridWorld`, `seed` and `rollupCache` together; it then resolves the field entry with [[src/farmbench/engine/spatial/grid-tick.ts#gridEntryFor]], derives per-zone strip indices with [[src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField]], and reads each zone mean through [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean]]. The returned object carries `cellM`, `checksum`, the whole-field moisture mean from [[src/farmbench/engine/spatial/grid-tick.ts#gridMoistureMean]], and a `zoneMoistureMm` map keyed by zone id.

Each zone mean is memoized by `[[src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean]]` over the strip indices derived by `zoneStripsForField` from the field's acreage and zone list; the checksum is the grid entry's deterministic digest and `cellM` exposes resolution. All of this is scoped to the session's `gridWorld`, so rasters never leak between runs, and no raster array is ever placed in a tool response. The summary is advisory-only: an agent uses it to compare zones, while settlement still reads the engine grid truth.

### get_grid_status entry

The single `get_grid_status` entry pages grid rows and overlays work-order coverage and persisted dirty chunks.

[[src/farmbench/tools/registry/grid.ts#gridToolEntries]] registers it at order 1.7 with `readOnly: true`. [[src/farmbench/tools/registry/grid.ts#readCursorLimit]] accepts `cursor` or `offset` (default 0) and `limit` (default 25), and the handler first calls [[src/farmbench/engine/zone-observability.ts#pagingError]], refusing an invalid cursor/limit or a limit above 25 with `BATCH_TOO_LARGE` and the reason `cursor/limit invalid or limit > 25`; other paging errors keep their own code. An unknown `fieldId`/`field_id` resolved via `stringArgAny` returns `UNKNOWN_ID`. For each field the row reports the persisted `gridRef` or `null`, the `liveGrid` summary, `activeOrders` (orders not `complete` or `cancelled`, trimmed to id/operation/status/progressPct), and `dirtyZones` deduplicated from order `zoneProgress` values strictly between 0 and 100. When a `db` and `runId` are present the handler calls [[src/farmbench/persistence/grid-snapshots.ts#getGridStatus]] and adds `snapshotLayers` carrying the snapshot id, layer and dirty chunk ids. [[src/farmbench/engine/zone-observability.ts#paginate]] produces `grids`, `total` and `nextCursor`, and the response echoes the top-level `snapshotId` or `null`.

## Structure sale and build tools

Structures are sold through an engine-quoted auction path and replaced through a published build table.

Both handlers refuse caller-supplied money: a sale ignores price and transport overrides, and a build derives cost from square footage or capacity. The two entries sit adjacent in the machinery and operations domains (orders 46.6 and 46.7) and keep NAV structures consistent with the ledger, herds and machines.

Money is engine-derived in both directions. The sale nets the condition-scaled resale value against `[[src/farmbench/engine/machinery.ts#AUCTION_COMMISSION_RATE]]` (3%) and `[[src/farmbench/engine/machinery.ts#AUCTION_TRANSPORT_CENTS]]` (15,000 cents) through `auctionSettlement`, then books a balanced cash/structures/income entry; the build prices against the published spec table and refuses duplicate ids. An agent therefore cannot realize NAV above the engine basis by supplying a price, which is the same trust boundary enforced for livestock product sales.

### Structure tool entries

The entries register the sale and replacement-build actions with their phase and ordering.

[[src/farmbench/tools/registry/structures.ts#structuresToolEntries]] exports both. `sell_structure` is a `machinery` action at order 46.6, and `build_structure` is an `operations` action at order 46.7; both run in `M/A/E`. `build_structure` carries a closed `inputSchema` that requires `structureKind` (`barn`, `machine_shed` or `grain_bin_hopper`) and allows `sqFt`, `capacityBu` and `contractorId` with `additionalProperties: false`, so an unknown kind or stray key is refused at the boundary rather than in the handler. `[[src/farmbench/tools/registry/structures.ts#IGNORED_STRUCTURE_PRICE_ARGS]]` and `[[src/farmbench/tools/registry/structures.ts#IGNORED_STRUCTURE_TRANSPORT_ARGS]]` collect eight price-like and two transport keys that `sell_structure` echoes back in `ignoredArgs`; `grain_bin_hopper` capacity defaults to 1,000 bu and is capped at 100,000.

### sell_structure sale path

The sale values a structure at its conditioned resale basis and refuses in-use or liened assets.

[[src/farmbench/tools/registry/structures.ts#structureInUse]] gates the sale: a structure holding positive-quantity inventory, a `fuel_tank` with a diesel delivery in transit, a structure housing a herd, one sheltering a laid-up machine, or one whose id appears in an active/reserved/paused work order's `effectData` all produce `PRECONDITION_FAILED` with a `reason` and an `enablingTool` (`manage_storage`, `move_herd` or `draw_machine_from_layup`). The lien check uses [[src/farmbench/engine/lender.ts#lienSaleGuard]] over `programsState.applications`; a refusal writes [[src/farmbench/engine/credit.ts#COVENANT_COLLATERAL_SALE_MARKER]] through [[src/farmbench/engine/credit.ts#withCovenantMarker]] and returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`. [[src/farmbench/tools/registry/structures.ts#IGNORED_STRUCTURE_PRICE_ARGS]] and [[src/farmbench/tools/registry/structures.ts#IGNORED_STRUCTURE_TRANSPORT_ARGS]] collect the price-like and transport keys echoed back in `ignoredArgs`, so a caller never sets the gross. [[src/farmbench/tools/registry/structures.ts#structureSaleGrossCents]] reads the condition-scaled resale value and [[src/farmbench/engine/machinery.ts#auctionSettlement]] with [[src/farmbench/engine/machinery.ts#AUCTION_TRANSPORT_CENTS]] derives commission and net proceeds; the handler books cash debit, structures credit and `other_income`/`losses` balancing entries, removes the structure, drops any `housingId`/`layUpStructureId` pointing at it, and clears seams through [[src/farmbench/engine/protected-cultivation.ts#clearProtectedStructureSeams]].

### build_structure build path

The build path prices a fixed structure by footprint or a hopper bin by bushel capacity.

For `grain_bin_hopper`, `capacityBu` defaults to 1,000 and must be finite, positive and at most 100,000; cost is [[src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents]] prorated per 1,000 bu and full resale value is 800,000 cents per 1,000 bu, with `ownerHours: 0` and an `estimate`/`low` provenance. For fixed kinds, [[src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_BUILD_SPECS]] supplies the cap: `sqFt` must be finite, positive and no larger than `spec.sqFt`, and cost and resale scale by `sqFt / spec.sqFt`. An unknown kind returns `UNKNOWN_STRUCTURE_KIND`, an existing id returns `DUPLICATE_STRUCTURE`, insufficient cash returns `INSUFFICIENT_CASH`, and an unknown `contractorId` returns `UNKNOWN_CONTRACTOR`; with no contractor, `spec.ownerHours` are added to `extendedSystems.wellbeing.workedHoursToday`. The asset is appended through [[src/farmbench/engine/infrastructure-assets.ts#buildFixedStructure]] or [[src/farmbench/engine/infrastructure-assets.ts#buildGrainBinStructure]], and the result reports cost, owner hours, capacity/footprint, resale basis and provenance.
