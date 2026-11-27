# Stage 1 — Identity, service ID and discovery

**Claim scope.** Verify service id `trucking`, its catalog constants, single exposure via the contractor tools, the 8-week quote surface, shared-market `contractorSource`, the external-labor gate, and that `trucking` is not aliased to `hauling` or elevator delivery. All claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| Service id is exactly `trucking` in the service union | `engine/contractor-capacity.ts#ContractorService` `:14–23` (`trucking` at `:20`) | source-verified | pass |
| Display constants: 900¢ base, peak 31, spread 3, 50 crew-days, `haul` operation | `contractor-capacity.ts#BASE_RATE_CENTS` `:26–36` (`:32`), `#PEAK_WEEK` `:39–49` (`:45`), `#SEASON_SPREAD_WEEKS` `:52`, `#BASE_POOL_CREW_DAYS` `:55–65` (`:61`); `tools/registry/machinery.ts#opMap` `:1224–1235` (`:1230`) | source-verified | pass |
| `CONTRACTOR_SERVICES` lists `trucking` once | `machinery.ts#CONTRACTOR_SERVICES` `:92–102` (`:98`) | source-verified | pass |
| `hire_contractor` and `get_contractor_market` registered exactly once, provider-visible | `machinery.ts:843–884`, `:885–1427`; `registry.ts#TOOL_REGISTRY` `:380–429`, `#TOOL_BY_NAME` uniqueness `:432–441`, `#providerVisibleTools` `:520–522` | source-verified | pass |
| `get_machinery_status` publishes 8 weeks of quotes | `machinery.ts:181–238` (8-week array `:208`, adjusted pct `:214–217`, `nextAvailableWeek` `:219–231`) | source-verified | pass |
| `get_shared_market` exposes capacity with `contractorSource` | `foundation.ts:146–153`, `:817–819`, `#sharedMarketReport` `:612–620`; `competitor-arena.ts#competitorArenaSummary` `:196–233`; source field only at `advanced-systems.ts#get_competitors` `:1805–1811` | source-verified | **fail (CT-09)** |
| `trucking` visible in published competitor contractor rows | `advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` `:111–117` | source-verified | **fail (CT-09)** |
| `hire_contractor` hidden / rejected when external labor disallowed | `registry.ts#availableToolsForState` `:498–517` (name check `:510–512`); `tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` `:95–100`; `dispatcher.ts#invokeToolCore` `:966–979`; `labour-management.ts#externalLaborAllowed` `:128–130` | source-verified | pass |
| `trucking` not aliased to `hauling`/elevator delivery | Service list `:92–102`, valid list `:953–963`; op map `:1230` maps `trucking → 'haul'` operation but the service id persists as `trucking` in bookings (`:1155`); elevator `scheduleHaulBooking` is advisory-only per `marketing-channels.md` and `logistics.ts#haul_load` `:620–852` is a separate tool | source-verified | pass with caveat |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (`phase '*'`, domain `machinery`, generated closed schema keyed by `input-schema-fallbacks.json#get_machinery_status`); `get_contractor_market` (`phase '*'`, `machinery`, generated schema with no per-tool key entry → `['action'] + COMMON_TOOL_ARG_KEYS`, `input-schema-fallbacks.ts#fallbackArgKeysFor:574–590`); `hire_contractor` (`phase 'M/A/E'`, `machinery`, schema keys include `service`, `operation`, `fieldId`/`field_id`, `bookOnly`/`book_only`, `startDay`/`start_day`, `boundaryId`, `acres`, `rateCentsPerAcre`, `rate`, `cancellationPct`/`cancellation_pct` from the JSON key table). Provider projection: `registry.ts#exportToolSchemas:586–645` with `TOOL_SCHEMA_VERSION = 1` (`:196`). Dry-run flag injected because `machinery` is in `DRY_RUN_DOMAINS` (`:198–209`).
- **Registration/availability predicate.** `TOOL_REGISTRY` built from `machineryToolEntries` (`registry.ts:169`), sorted (`:380–429`), names unique (`:432–441`), placeholders hidden (`:520–522`). `availableToolsForState` filters phase via `isToolAvailableInPhase` (`registry-types.ts:118–126`), then the explicit `hire_contractor` external-labor check (`registry.ts:510–512`); dispatcher re-checks external labor with `EXTERNAL_LABOR_DISABLED` (`dispatcher.ts:966–979`).
- **Handler.** `get_machinery_status` `invoke` (`machinery.ts:190–238`); `get_contractor_market` `invoke` (`:851–883`); `hire_contractor` `invoke` (`:894–1425`). Validation uses `validateToolArgs` (`tool-validation.ts:39–71`) and args are normalized by `normalizeToolArgKeys` at the handler boundary (`dispatcher.ts:1385–1389`).
- **Engine mutation.** Read tools mutate nothing. `hire_contractor` immediate path posts `contractor_expense`/`cash` (`:1317–1329`), wear/fuel (`:1330–1368`), work order (`:1369–1390`), standing +2 (`:1391–1406`). Future path writes a `contractor_booking` scheduled item (`:1149–1165`).
- **Scheduler/Night caller.** `get_contractor_market`/`get_machinery_status` are synchronous reads; the future booking is consumed by `coop-system.ts#settleDueContractorBookings:402–515`, invoked from `labor-system.ts#runNightDomainPasses:606–611` inside the canonical `labor` slot (`tick.ts#CANONICAL_SYSTEM_ORDER:26–43`, `runTick:80–106`).
- **Persisted state + invariants.** Quote helpers read only seed/state; bookings persist in `state.scheduled` (`machinery.ts:1150–1164`). Unique scheduled ids enforced by `invariants.ts:831–832` and due-day sweep `:942–945`; reputation bounds by `invariants-community.ts:59–89`.
- **Observation/alert.** Tool responses carry `contractor.weekIndex`/`quotes` (`:238`) and `firstWeek`/`weekCount`/`quotes`/`contractorScore`/`cancellationPct` (`:873–880`). `buildObservation` exposes only `contractor.bookings` and `npcContractorCapacityPct` (`observe.ts#Observation.contractor:1504–1513`, `observe-views.ts:2372–2384`) plus `allowExternalLabor` (`observe.ts:1749`).
- **Ledger/NAV settlement.** No settlement on reads; future booking cost is off-NAV until Night (CT-10). Standing read source is `contractorContext` (`machinery.ts:121–130`).
- **Evidence class:** every row above is **source-verified**; no committed artifact or runtime probe was used to establish status.

## Gates

- **Exposed:** pass for the machinery tools (one entry each, provider-visible, complete closed schema); partial for shared-market discovery (CT-09, CT-13, CT-14).
- **Reachable:** pass — `phase '*'` reads, `M/A/E` hire, external-labor gate enforced in both registry and dispatcher, no hidden caller prerequisite.
- **Executed:** pass for tool routing through `invokeTool`; phase declaration is not rechecked at dispatch (CT-11).
- **Effective:** pass for identity/constants; the shared `haul` operation label does not turn a booking into a delivery (stage 2).
- **Observable+recoverable:** partial — quotes are available on demand, but `buildObservation` and `get_shared_market` omit the trucking-specific discovery fields (CT-06, CT-09).
- **Settled+durable:** pass for standing persistence (`reputation.ts#adjustReputation:119–151`).
- **Repeatable+economical:** not verifiable without a fixed-seed dispatcher run; source arithmetic is deterministic.

Findings: CT-09, CT-11, CT-13, CT-14 (and CT-06 cross-reference).
