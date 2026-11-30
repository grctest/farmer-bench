# Findings and fixes — generator (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 2 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

### F-OBS [Low] Infrastructure observation projection still omits an assets array

- **Evidence (source-verified):** src/farmbench/engine/observe-views.ts#projectInfrastructureView publishes machines, structures, power and winterisation but no infrastructure-asset array; notices now honour `notice.enablingTool` and status reads remain rich, so this is an observation-surface gap rather than hidden state.
- **Exact fix:** Add an `assets` projection (id, kind, conditionPct, dueDay, failed) to `projectInfrastructureView` while keeping the status tool unchanged.
- **Positive regression:** a failed asset appears in the projected observation with its repair enabling tool
- **Negative regression:** a healthy asset publishes no repair tool.

### F-ECON [Low] No fixed-seed entity-level economics evidence

- **Evidence (source-verified):** Costs, condition decay and the live consequence (generatorInfrastructureFactor / powerAvailable consume registered capacity and fuel) are source-verified, but no authorized fixed-seed 365-day entity margin exists; the whole-farm reference artifact is a committed-artifact, not this entity's profit.
- **Exact fix:** With operator authorization, run a seeded 365-day season booking build/repair/inspection and report the entity-attributable cash/NAV delta.
- **Positive regression:** a seeded season shows one posted cost and a measurable consequence delta
- **Negative regression:** an identical replay posts no duplicate cost.

## Resolved since the prior audit

- **F-01.** Closed by `tools/registry-work-orders.ts construct_infrastructure keyed by assetId + tools/registry/infrastructure.ts#repair_infrastructure_asset`; construct work orders are asset-bound and validated before restoring condition
- **F-02.** Closed by `src/farmbench/engine/events.ts#createEventSystem + infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS/#applyStructureWeatherDamage`; storm events now pass assetIds and wire the exported damage-event authority
- **F-03.** Closed by `src/farmbench/engine/observe-views.ts honouring notice.enablingTool + observe-alerts.ts#noticeEnablingTool`; due/failure notices now carry an actionable enabling tool
- **F-04.** Closed by `src/farmbench/engine/observe-views.ts honouring notice.enablingTool + observe-alerts.ts#noticeEnablingTool`; due/failure notices now carry an actionable enabling tool
- **F-05.** Closed by `src/farmbench/tools/registry/infrastructure.ts#protect_flood_assets + infrastructure-assets.ts#protectAssetsFromFlood`; flood protection admits infrastructure asset ids and echoes protectedInfrastructureAssetIds
- **F-06.** Closed by `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents delegating to scoring-nav-helpers.ts#infrastructureAssetNavValueCents; STRUCTURE_DAMAGE_EVENT_IDS wired`; one NAV pricer is authoritative and the event-id constant is live
- **F-07.** Closed by `register_infrastructure_asset records conditionPct:100 in src/farmbench/tools/registry/infrastructure.ts`; registration cash matches opening NAV basis
- **F-G1.** Closed by `src/farmbench/tools/registry/infrastructure.ts calling power-system.ts#installGenerator with GENERATOR_REGISTRATION_KW / GENERATOR_REGISTRATION_FUEL_L at conditionPct:100`; registration now creates real capacity, fuel and auto-transfer

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
