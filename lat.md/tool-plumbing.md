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
