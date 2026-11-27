# Tool plumbing

Livestock handlers, work-order variants, system tool groups, and provider discovery complete the tool layer.

These files hold the handler bodies behind the registry entries described in [[tool-catalog]]. See [[tool-domains#Result codes]] for shared status semantics.

## Livestock tools

Livestock, husbandry, follow-up, depth, parasites, sales, bees, and apiary handlers cover animal actions.

[[src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock]] and [[src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry]] handle core care. [[src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth]] and [[src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups]] cover detail work, while [[src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions]] handles parasites.

## Livestock sales and processing

Sales and processor queues connect animals to markets and plants.

[[src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct]] sells products and [[src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct]] resolves species. [[src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue]] manages processing capacity.

## Bees and apiary

Bee placement, feeding, watering, contracts, harvest, and upkeep are separate handlers.

[[src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees]] routes bee actions, with [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace]] and [[src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed]] covering placement and feed. [[src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts]] and [[src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney]] cover contracting and harvest, and [[src/farmbench/tools/livestock/bees.ts#beesToolEntries]] registers the group.

## Apiary upkeep

Hive briefings, seam upserts, and stand plans keep apiary state consistent.

[[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#parseHiveBriefing]] parses briefings, [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#upsertApiarySeam]] writes seams, and [[src/farmbench/tools/livestock/registry-apiary-upkeep.ts#requireStandPlan]] requires a plan. [[src/farmbench/tools/livestock/index.ts]] re-exports the group.

## Work-order variants

Per-operation work-order tools keep planting, harvest, lime, termination, activation, and zones separate.

[[src/farmbench/tools/registry-work-order-activation.ts]], [[src/farmbench/tools/registry-work-order-harvest.ts]], [[src/farmbench/tools/registry-work-order-lime.ts]], and [[src/farmbench/tools/registry-work-order-zones.ts]] hold their handlers, while [[src/farmbench/tools/registry-work-orders.ts]] wires the shared group and owns the zoned-terminate builder so the hub/split import stays one-directional.

## System tool groups

Clock, foundation, information economy, events, records, land auctions, machinery configuration, logistics, manure, and operations each register their own tools.

[[src/farmbench/tools/registry/clock.ts#clockToolEntries]] and [[src/farmbench/tools/registry/foundation.ts#foundationToolEntries]] cover time and placeholders. [[src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries]] and [[src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries]] cover information markets and events, with record tools in [[src/farmbench/tools/registry/info-records.ts]]. [[src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries]] and [[src/farmbench/tools/registry/manure.ts#manureToolEntries]] cover land and manure.

## Machinery and operations tools

Machinery configuration, logistics, and operations tools manage fleets and workloads.

[[src/farmbench/tools/registry/machinery-configure.ts]] and [[src/farmbench/tools/registry/machinery-logistics.ts]] cover fleet setup and movement, while [[src/farmbench/tools/registry/operations.ts#operationsToolEntries]] covers operational commands. [[src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries]] manages ditch/culvert assets, [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] files event-linked aid, and [[src/farmbench/tools/registry/operations.ts#operationsToolEntries]] records succession plans (`plan_succession` only; ownership transfer was removed under Plan 29 Batch 6). [[src/farmbench/providers/cli.ts#runModelsCli]] exposes provider discovery and preflight to operators.

## Livestock action tables

Core, husbandry, and follow-up livestock handlers dispatch through explicit action tables.

[[src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock]] keeps herd lookup and scoping, then dispatches feed/collect/water/sell through a handler table. [[src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry]] and [[src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups]] do the same for breeding/health and follow-up actions, preserving every action alias.

## Grid observability tool

The grid tool exposes live grid geometry and persisted snapshot truth without ever dumping the full raster to an agent.

It lives in the `observe` domain as a read-only entry with phase `'*'`, so it is available in every phase and is deliberately excluded from dry-run wrapping (see [[tool-domains#Dry run]]). The handler pulls live values from the spatial grid and rollup cache, and overlays the persisted snapshot only when a run store is attached through [[src/farmbench/tools/registry/grid.ts#GridToolContext]].

### Live grid summary

The live summary turns a field's grid reference and zones into bounded cell, checksum and moisture values.

[[src/farmbench/tools/registry/grid.ts#liveGridSummary]] returns `null` unless the invocation context carries `gridWorld`, `seed` and `rollupCache` together; it then resolves the field entry with [[src/farmbench/engine/spatial/grid-tick.ts#gridEntryFor]], derives per-zone strip indices with [[src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField]], and reads each zone mean through [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean]]. The returned object carries `cellM`, `checksum`, the whole-field moisture mean from [[src/farmbench/engine/spatial/grid-tick.ts#gridMoistureMean]], and a `zoneMoistureMm` map keyed by zone id.

### get_grid_status entry

The single `get_grid_status` entry pages grid rows and overlays work-order coverage and persisted dirty chunks.

[[src/farmbench/tools/registry/grid.ts#gridToolEntries]] registers it at order 1.7 with `readOnly: true`. [[src/farmbench/tools/registry/grid.ts#readCursorLimit]] accepts `cursor` or `offset` (default 0) and `limit` (default 25), and the handler first calls [[src/farmbench/engine/zone-observability.ts#pagingError]], refusing an invalid cursor/limit or a limit above 25 with `BATCH_TOO_LARGE` and the reason `cursor/limit invalid or limit > 25`; other paging errors keep their own code. An unknown `fieldId`/`field_id` resolved via `stringArgAny` returns `UNKNOWN_ID`. For each field the row reports the persisted `gridRef` or `null`, the `liveGrid` summary, `activeOrders` (orders not `complete` or `cancelled`, trimmed to id/operation/status/progressPct), and `dirtyZones` deduplicated from order `zoneProgress` values strictly between 0 and 100. When a `db` and `runId` are present the handler calls [[src/farmbench/persistence/grid-snapshots.ts#getGridStatus]] and adds `snapshotLayers` carrying the snapshot id, layer and dirty chunk ids. [[src/farmbench/engine/zone-observability.ts#paginate]] produces `grids`, `total` and `nextCursor`, and the response echoes the top-level `snapshotId` or `null`.

## Structure sale and build tools

Structures are sold through an engine-quoted auction path and replaced through a published build table.

Both handlers refuse caller-supplied money: a sale ignores price and transport overrides, and a build derives cost from square footage or capacity. The two entries sit adjacent in the machinery and operations domains (orders 46.6 and 46.7) and keep NAV structures consistent with the ledger, herds and machines.

### Structure tool entries

The entries register the sale and replacement-build actions with their phase and ordering.

[[src/farmbench/tools/registry/structures.ts#structuresToolEntries]] exports both. `sell_structure` is a `machinery` action at order 46.6, and `build_structure` is an `operations` action at order 46.7; both run in `M/A/E`. `build_structure` carries a closed `inputSchema` that requires `structureKind` (`barn`, `machine_shed` or `grain_bin_hopper`) and allows `sqFt`, `capacityBu` and `contractorId` with `additionalProperties: false`.

### sell_structure sale path

The sale values a structure at its conditioned resale basis and refuses in-use or liened assets.

[[src/farmbench/tools/registry/structures.ts#structureInUse]] gates the sale: a structure holding positive-quantity inventory, a `fuel_tank` with a diesel delivery in transit, a structure housing a herd, one sheltering a laid-up machine, or one whose id appears in an active/reserved/paused work order's `effectData` all produce `PRECONDITION_FAILED` with a `reason` and an `enablingTool` (`manage_storage`, `move_herd` or `draw_machine_from_layup`). The lien check uses [[src/farmbench/engine/lender.ts#lienSaleGuard]] over `programsState.applications`; a refusal writes [[src/farmbench/engine/credit.ts#COVENANT_COLLATERAL_SALE_MARKER]] through [[src/farmbench/engine/credit.ts#withCovenantMarker]] and returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`. [[src/farmbench/tools/registry/structures.ts#IGNORED_STRUCTURE_PRICE_ARGS]] and [[src/farmbench/tools/registry/structures.ts#IGNORED_STRUCTURE_TRANSPORT_ARGS]] collect the price-like and transport keys echoed back in `ignoredArgs`, so a caller never sets the gross. [[src/farmbench/tools/registry/structures.ts#structureSaleGrossCents]] reads the condition-scaled resale value and [[src/farmbench/engine/machinery.ts#auctionSettlement]] with [[src/farmbench/engine/machinery.ts#AUCTION_TRANSPORT_CENTS]] derives commission and net proceeds; the handler books cash debit, structures credit and `other_income`/`losses` balancing entries, removes the structure, drops any `housingId`/`layUpStructureId` pointing at it, and clears seams through [[src/farmbench/engine/protected-cultivation.ts#clearProtectedStructureSeams]].

### build_structure build path

The build path prices a fixed structure by footprint or a hopper bin by bushel capacity.

For `grain_bin_hopper`, `capacityBu` defaults to 1,000 and must be finite, positive and at most 100,000; cost is [[src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents]] prorated per 1,000 bu and full resale value is 800,000 cents per 1,000 bu, with `ownerHours: 0` and an `estimate`/`low` provenance. For fixed kinds, [[src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_BUILD_SPECS]] supplies the cap: `sqFt` must be finite, positive and no larger than `spec.sqFt`, and cost and resale scale by `sqFt / spec.sqFt`. An unknown kind returns `UNKNOWN_STRUCTURE_KIND`, an existing id returns `DUPLICATE_STRUCTURE`, insufficient cash returns `INSUFFICIENT_CASH`, and an unknown `contractorId` returns `UNKNOWN_CONTRACTOR`; with no contractor, `spec.ownerHours` are added to `extendedSystems.wellbeing.workedHoursToday`. The asset is appended through [[src/farmbench/engine/infrastructure-assets.ts#buildFixedStructure]] or [[src/farmbench/engine/infrastructure-assets.ts#buildGrainBinStructure]], and the result reports cost, owner hours, capacity/footprint, resale basis and provenance.
