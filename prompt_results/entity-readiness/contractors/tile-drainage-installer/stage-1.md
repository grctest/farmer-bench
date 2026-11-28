# Stage 1: Identity, service ID and discovery

This document audits the **identity, service id and discovery** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Service id / operation | `CONTRACTOR_SERVICE_IDS` `contractor-capacity.ts:32-42` includes `tiling`; `opMap` `machinery.ts:2566-2577` maps to `till` | source-verified |
| Constants | `BASE_RATE_CENTS.tiling=12000¢/acre (catalog base; dead in handler)` `:60-70`; `PEAK_WEEK.tiling=38` `:73-83`; `SEASON_SPREAD_WEEKS=3` `:86`; `BASE_POOL_CREW_DAYS.tiling=12` `:89-99` | source-verified |
| Label | `CONTRACTOR_SERVICE_LABELS` `machinery.ts:430-440` and `contractor-capacity.ts:45-57` | source-verified |
| Tools | `m machineryToolEntries` (`tools/registry/machinery.ts`) — `get_contractor_market` order 71.9, `hire_contractor` order 72, `cancel_contractor_booking` order 72.5; named exports at :3157-3164; no shadow registration | source-verified |
| Schema | `TOOL_REGISTRY` wraps with generated closed schema via `withRequiredArgs`/`fallbackInputSchema` (`tools/registry.ts:255-269,587-631`); `hire_contractor` requires one of `service|operation` and one of `fieldId|field_id` (`:292-295`); `exportToolSchemas` `:802-861`; `providerVisibleTools` `:736-738` | source-verified |
| Availability | `availableToolsForState` (`tools/registry.ts:714-733`) filters phase `M/A/E`, `hire_contractor` hidden when `externalLaborAllowed(state)` false (`engine/labour-management.ts:154`); read tools phase `*` | source-verified |
| Quotes | `contractorMarketView` `machinery.ts:543-593` publishes nine weeks in both read tools (Q9); observation publishes eight (`observe-views.ts:3255+`) | source-verified |

## Gate assessment

All applicable gates pass on source evidence for this stage.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Service id / operation | `CONTRACTOR_SERVICE_IDS` | source-verified |
| Constants | `BASE_RATE_CENTS.tiling=12000¢/acre (catalog base; dead in handler)` | source-verified |
| Label | `CONTRACTOR_SERVICE_LABELS` | source-verified |
| Tools | `m machineryToolEntries` | source-verified |
| Schema | `TOOL_REGISTRY` | source-verified |
| Availability | `availableToolsForState` | source-verified |
| Quotes | `contractorMarketView` | source-verified |

## Findings raised by this stage

None.

## Now-fixed / resolved (not current defects)

Compact-observation contractor booking slice and 8-week quotes are now implemented (`observe-views.ts:3180-3408`, `observe.ts:2078-2146`) — the stale 'no compact observation' findings are resolved. Also resolved: Night +2/−3 and expiry forfeiture (`coop-system.ts:501-559,1171-1198`), integer-acre check (`machinery.ts:2165-2178`), adjusted market quotes (`machinery.ts:543-593`), zero owned-machine wear/fuel for hires (`machinery.ts:3000-3002,3086-3088`), due-year-aware capacity (`machinery.ts:495-522`).
