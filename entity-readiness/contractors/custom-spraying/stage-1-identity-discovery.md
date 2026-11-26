# Stage 1 — Identity, service ID, and discovery

**Stage verdict: Partially functional.** The `spraying` ID, constants and single registration are correct in source; the exported schema and discovery surfaces omit the arguments needed to book it, and `contractorSource` is published by a different tool than the prompt states.

## Evidence matrix

| Claim | Evidence (source symbol) | Class |
|---|---|---|
| Service ID is exactly `spraying` | `contractor-capacity.ts:14-23` `ContractorService` union; `machinery.ts:92-102` `CONTRACTOR_SERVICES` includes `spraying` once | source-verified |
| Display name / 900¢ base / peak 16 / spread 3 / 40 crew-days / op `spray` | `contractor-capacity.ts:26-36` `BASE_RATE_CENTS.spraying=900`; `:39-49` `PEAK_WEEK.spraying=16`; `:52` `SEASON_SPREAD_WEEKS=3`; `:55-65` `BASE_POOL_CREW_DAYS.spraying=40`; `machinery.ts:1224-1235` `opMap.spraying='spray'` | source-verified |
| One registration each for hire and market reads | `registry.ts:113,169` `orderedTools` spreads `machineryToolEntries` once; `machinery.ts:885-1427` `hire_contractor` (order 72), `:842-884` `get_contractor_market` (order 71.9), `:181-305` `get_machinery_status` (order 43); `registry.ts:431-439` duplicate-name guard | source-verified |
| `get_machinery_status` publishes 8 weeks | `machinery.ts:206-233` `remainingByWeek = Array.from({length:8})` and `contractor` block | source-verified |
| `get_shared_market` exposes capacity | `foundation.ts:146-153` tool; `:612-621` `sharedMarketReport` → `competitorArenaSummary`; `competitor-arena.ts:196-229` includes `npcContractorCapacityPct` | source-verified |
| `contractorSource` is `npc_arena`/`seeded_regional_market` | Published by `get_competitors`, not `get_shared_market`: `advanced-systems.ts:1780-1814` `contractorSource` | source-verified |
| `hire_contractor` hidden when external labour disallowed | `registry.ts:498-517` `availableToolsForState` line 510; `dispatcher.ts:966-979`; `tool-codes.ts:94-100` `EXTERNAL_LABOR_GATED_TOOLS` | source-verified |
| Provider schema admits every handler argument | **Fails**: `input-schema-fallbacks.ts` has no entry for `hire_contractor`; `TOOL_ARG_ALIASES` (`registry-types.ts:206-245`) has no `service`, `bookOnly`, `startDay`, `cancellationPct`, `rateCentsPerAcre`, `boundaryId`; closed schema at `registry.ts:242-256,586-630` | source-verified |

## Full trace

**Public tool/action + exact schema.** `hire_contractor` (`machinery.ts:888-894`): domain `machinery`, action `hire_contractor`, phase `M/A/E`. Its *effective* handler surface is `service|operation`, `fieldId|field_id`, `acres`, `bookOnly|book_only`, `startDay|start_day`, `endDay|end_day`, `cancellationPct`, `rateCentsPerAcre|rate`, `boundaryId|boundary_id`, `grade` (`machinery.ts:896-1129`). Its *exported* schema is the generated fallback `{type:'object', additionalProperties:false, properties:{action, ...COMMON_TOOL_ARG_KEYS, dry_run}}` (`registry.ts:392-402`, `input-schema-fallbacks.ts:422-571`), which omits `service`, `operation`, `bookOnly`, `book_only`, `start_day`, `end_day`, `cancellationPct`, `rateCentsPerAcre`, `boundaryId`, `boundary_id`. `get_contractor_market` (`machinery.ts:845-850`) and `get_machinery_status` (`machinery.ts:184-189`) are read-only, phase `*`. `spray_field` required alternatives are declared (`registry.ts:267-271`).

**Registration/availability predicate.** `TOOL_REGISTRY` sorted once (`registry.ts:380-429`); `providerVisibleTools()` hides only placeholders (`registry.ts:520-522`) — all three are provider-visible. `availableToolsForState` applies phase, domain prerequisite and the `hire_contractor` external-labour predicate (`registry.ts:502-516`). `externalLaborAllowed` reads `state.runConfig.allowExternalLabor !== false` (`labour-management.ts:127-130`); dispatcher adds a second gate (`dispatcher.ts:966-979`) returning `EXTERNAL_LABOR_DISABLED` (`tool-codes.ts:95-100`).

**Handler.** `machinery.ts:894-1425`. Service resolution `:896-897`; unknown service `:953-970`; field/acres `:994-1009`; booking branch `:1016-1191`; immediate branch `:1192-1425`.

**Engine mutation.** Booking appends a `contractor_booking` scheduled item (`machinery.ts:1149-1164`) with no cash posted; market reads are pure (`machinery.ts:851-882`, `:190-303`).

**Scheduler/Night caller.** `settleDueContractorBookings` is called by `runNightDomainPasses` (`labor-system.ts:606-611`) inside `createLaborSystem` (`:623`) under `createStandardSystems` (`systems.ts:157,195`) and `runTick` (`tick.ts:26,80`).

**Persisted state + invariants.** Booking fields persisted on `state.scheduled`: `id`, `dueDay`, `dueYearIndex`, `kind`, `amountCents`, `productId`, `quantity` (crew-days), `unit`, `supplierId` (field). `assertStateInvariants` checks scheduled id uniqueness and `dueDay` integer (`invariants.ts:831,942-945`); `FOUNDATION_BOUNDS.maxContractorTerms = 32` (`foundation-seams.ts:16`) enforced at `machinery.ts:1081-1090`. `scheduled.amountCents` is **not** in the integer sweep (CS-02).

**Observation/alert.** `get_machinery_status` returns 8-week quotes with `remainingCapacityPct`, `quotedRateCents`, `index`, `nextAvailableWeek` (`machinery.ts:206-233`). `get_contractor_market` returns raw quotes plus `contractorScore`, `cancellationPct` (`machinery.ts:856-880`). `buildObservation` publishes `allowExternalLabor` (`observe.ts:1749`) and a contractor view with bookings only (`observe.ts:1503-1513`; `observe-views.ts:2372-2384`). `opportunities` advertises `hire_contractor` (`profit-opportunities.ts:296-301`). No notice-code alert exists for contractor codes (`observe-alerts.ts:1550-1556` maps none).

**Ledger/NAV settlement.** Discovery reads post nothing. NAV sees no effect until a booking settles (stage 9). `scoreFarmRun` (`scoring.ts:813`) reads cash/ledger, so only actual postings move NAV.

**Findings:** CS-03 (High), CS-06 (Medium), CS-11 (Low).
