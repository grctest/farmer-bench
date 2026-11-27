# Stage 1 — Tool exposure

## Question

Are the paged zone/grid/herd read tools registered, routed, callable from a fixed-seed run, and expressed in the schema the agent actually sees?

## Intended contract (docs)

`lat.md/tool-catalog.md#Observation and memory` names `[[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]]` as the telemetry/zone reader group. `lat.md/tool-domains.md#Schema fallbacks` says generated fallback schemas expose handler argument keys so native tool-callers can send real arguments. `lat.md/tools.md#Tool registry` says one immutable catalog declares every tool and `providerVisibleTools` hides gated placeholders. `lat.md/agent-readiness.md#Strictly crops-only farmer` records that `observabilityToolEntries` is live on a `--seed 1` dispatcher run.

## What works

- All nine audited tools are registered and provider-visible: `get_zone_alerts`, `get_field_status`, `get_zone_detail`, `get_grid_status`, `get_nav_breakdown`, `milk_test`, `variable_rate_apply`, `get_crop_guide`, `get_soil_status` (`listTools()` and `providerVisibleTools()` both `true`). Source: `observability.ts#observabilityToolEntries:1238-1249`.
- Public dispatcher calls on a `realism_v1` seed-1 session returned `OK` for `get_zone_alerts`, `get_field_status`, `get_zone_detail`, `get_grid_status`, `get_nav_breakdown`, `get_crop_guide`, `get_soil_status`. `milk_test {}` and `variable_rate_apply {}` correctly returned `VALIDATION_ERROR` (missing required args), i.e. routing reached their handlers.
- Pagination controls are present in the **provider-facing** generated schema, not just in handler code: `exportToolSchemas()` properties include `cursor`, `limit` for `get_zone_alerts`, `get_field_status`, `get_zone_detail`, `get_grid_status`, `get_nav_breakdown`, `milk_test`, `variable_rate_apply`; `include_zones` for `get_field_status`; `section` for `get_nav_breakdown`; `zones`/`zoneRates`/`cellM` for `variable_rate_apply`. Schema `additionalProperties: false` with these keys enumerated. This is the live path `registry.ts#exportToolSchemas:562-620 → providers/prompt.ts#providerToolsForSession:470-486`.
- Argument aliases are normalized at the boundary (`registry-types.ts#normalizeToolArgKeys`), so `field_id`/`fieldId`, `zone_id`/`zoneId` both reach handlers.

## What is broken or missing for an AI agent

- **No zone-specific gating in standard.** The tools are `phase: '*'` with no ruleset availability predicate; they are equally callable in a `standard` run, where zone reads return empty rows. An agent in a standard run sees tools named `get_zone_detail`/`get_zone_alerts` that can never produce data. Not a correctness failure (additive emptiness is the contract) but an orientation cost.
- **`get_nav_breakdown` shares one cursor across three sections.** `observability.ts:815-865` passes the same `cursor`/`limit` to `zoneGrowingLines`, `lotNavLines`, and `headLines` independently. If zone lines outnumber lot/head lines, a single page cursor cannot walk the longer section without over-paging the shorter ones. The per-section `nextCursor` values diverge; the tool returns all three (`zonesNextCursor`, `lotsNextCursor`, `headsNextCursor`) but offers no `section`-scoped offset. See F6 in findings.
- **The agent's primary read (`get_observation`) is not paged.** `buildObservation` emits the full zone alert list at `observe.ts:1338` with no cap, while the dedicated `get_zone_alerts` tool is the paged path. A text-only agent may never discover the paged tool from the compact observation.

## Fix

1. Add a ruleset/state availability predicate to the zone-only entries so standard runs do not advertise permanently-empty tools, or document the emptiness in each tool description.
2. Give `get_nav_breakdown` independent per-section cursors (`zonesCursor`, `lotsCursor`, `headsCursor`) while keeping `section` to select which slice to page.
3. Surface a compact `zoneAlerts` count plus a `get_zone_alerts` hint in `buildObservation` so the paged path is discoverable.

## Evidence citations

`src/farmbench/tools/registry/observability.ts#observabilityToolEntries:1238-1249`, `#getFieldStatus:91`, `#getZoneDetail:223`, `#getGridStatus:391`, `#getNavBreakdown:789`, `#getZoneAlerts:873`; `src/farmbench/tools/registry.ts#exportToolSchemas:562-620`; `src/farmbench/providers/prompt.ts#providerToolsForSession:470`; `--seed 1` probe fields: tool registration/visibility/ok/code table and generated-schema property list.
