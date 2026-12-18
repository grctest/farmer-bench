# Stage 1 — Identity, service ID and how the agent discovers it

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres, 10,000,000c cash) · horizon 365 days / 1,460 ticks. Runtime not re-probed. Evidence classes: source-verified / committed-artifact / runtime-probed (none) / historical.

**Stage verdict: Fully functional**, with Low-severity drift in duplicated service authorities.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 1.1 | The service id is exactly `hauling` and is a member of the closed service union and published id list | source-verified | `src/farmbench/engine/contractor-capacity.ts#ContractorService` (15–24), `#CONTRACTOR_SERVICE_IDS` (27–37) | Pass |
| 1.2 | `CONTRACTOR_SERVICES` in the machinery registry carries `hauling` | source-verified | `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` (401–411) — local duplicate of 1.1 | Pass (duplicate authority, HL-L1) |
| 1.3 | Display name is published | source-verified | `contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS.hauling = 'Custom hauling'` (40–52); a second copy in `machinery.ts#CONTRACTOR_SERVICE_LABELS` (415–425) | Pass; label is "Custom hauling", not the prompt's "Custom grain haul" (HL-L1) |
| 1.4 | `BASE_RATE_CENTS.hauling = 700` | source-verified | `contractor-capacity.ts#BASE_RATE_CENTS` (80–90) | Pass |
| 1.5 | `PEAK_WEEK.hauling = 31` | source-verified | `contractor-capacity.ts#PEAK_WEEK` (94–104) | Pass |
| 1.6 | `SEASON_SPREAD_WEEKS = 3` | source-verified | `contractor-capacity.ts#SEASON_SPREAD_WEEKS` (107) | Pass |
| 1.7 | `BASE_POOL_CREW_DAYS.hauling = 60` | source-verified | `contractor-capacity.ts#BASE_POOL_CREW_DAYS` (110–120) | Pass |
| 1.8 | The service maps to operation `haul` | source-verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` `opMap` (789–800) | Pass |
| 1.9 | `hireContractorToolEntry` is registered exactly once, provider-visible | source-verified | `machinery.ts` includes it once (1982) and re-exports it (2050); `TOOL_BY_NAME` is frozen and throws on duplicates (`tools/registry.ts`) | Pass |
| 1.10 | `getContractorMarketToolEntry` is registered once at order 71.9, phase `*` | source-verified | `machinery.ts` (1946–1982), `#getContractorMarketToolEntry` (2045–2047) | Pass |
| 1.11 | `hire_contractor` is phase `M/A/E` | source-verified | `hire-contractor.ts:205` | Pass |
| 1.12 | `get_machinery_status` publishes 8 weeks of quotes per service | source-verified | `machinery.ts#contractorMarketView(state, seed, 8)` (659), `#contractorMarketView` (448–498) | Pass |
| 1.13 | `get_shared_market` exposes capacity and a `contractorSource` of `npc_arena` or `seeded_regional_market` | source-verified | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` (928–931, 1007–1010); `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` (200–251) | Pass |
| 1.14 | `hire_contractor` is hidden when `externalLaborAllowed(state)` is false | source-verified | `tools/registry.ts#availableToolsForState` (1064–1073); `hire-contractor.ts:206`; `src/farmbench/engine/labour-management.ts#externalLaborAllowed` (148–150) | Pass |
| 1.15 | A disabled run also refuses the call at the dispatcher | source-verified | `src/farmbench/runner/dispatcher.ts` (1194–1207); `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` (94–100) | Pass |
| 1.16 | The service is not an alias of elevator `scheduleHaul`/`schedule_delivery`/`haul_load` | source-committed | `tools/registry.ts#ALIAS_TOOL_ENTRIES` (947–951) holds only consultation and environment aliases; the elevator tools are separate entries in `logistics.ts` | Pass |
| 1.17 | The provider schema admits `service`, `fieldId`/`field_id`, `startDay`, `endDay`, `bookOnly`, `boundaryId`, `grade`, `cancellationPct`, `rateCentsPerAcre`, `lotId`, `bushels`, `dest` | committed-artifact | `docs/reference/tools/machinery-4.json` (`hire_contractor.inputSchema.properties`); `src/farmbench/tools/input-schema-fallbacks.json` `tools.hire_contractor`; required alternatives `REQUIRED_TOOL_ARGS.hire_contractor = [['service','operation'],['fieldId','field_id']]` (`tools/registry.ts:516-519`) | Pass |
| 1.18 | `get_shared_market` can select every service it quotes | source-verified | `src/farmbench/tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` (179–187) omits `baling` and `drill`, while `foundation.ts#sharedMarketReport` defaults to `'drill'` (918) and the schema enum is that same list (223–234) | **Fail** (HL-L1) |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `hire_contractor` (machinery, action `hire_contractor`, phase `M/A/E`); `get_contractor_market` (machinery, action `get_contractor_market`, phase `*`); `get_machinery_status` (machinery, action `status`, phase `*`); `get_shared_market` (competitors, phase `*`, competitor-domain entry in `foundation.ts`). Provider schema for `hire_contractor` is the generated closed migration schema with required alternatives for `service`/`operation` and `fieldId`/`field_id`. |
| Registration and availability predicate | `machineryToolEntries` → `TOOL_REGISTRY` (stable sort by fractional order). `hire_contractor` at order 72, `get_contractor_market` at 71.9. `availableToolsForState` applies phase, `tool.available(state)` (`externalLaborAllowed`), and the explicit `hire_contractor` external-labor check. No prerequisite domain, no placeholder flag, no alias registration. |
| Handler | `hireContractorToolEntry.tool.invoke` → `src/farmbench/tools/registry/machinery/hire-contractor.ts`; `getContractorMarketToolEntry` → `contractorMarketView`; shared-market read → `foundation.ts#invokeE2` branch `get_shared_market` (1234–1262). |
| Engine mutation | None for identity; capacity helpers in `contractor-capacity.ts` (`contractorPoolCrewDays`, `contractorBookedShare`, `contractorWeekQuote`). |
| Scheduler/Night caller | Not applicable to discovery. |
| Persisted state and invariants | `CONTRACTOR_SERVICE_IDS` is the invariant authority for `assertScheduledItems` (`state/invariants-extra.ts:753-775`). |
| Observation/alert | `get_machinery_status.contractor.quotes` (9 rows × 8 weeks), `get_contractor_market.quotes` (9 rows × 8 weeks), `get_shared_market.contractor` (one detailed 8-week block, default `drill`) plus `contractorCapacity` rows (7 services). |
| Ledger/NAV settlement | Not applicable to discovery. |
| Exact source symbols | `ContractorService`, `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `hireContractorToolEntry`, `getContractorMarketToolEntry`, `availableToolsForState`, `externalLaborAllowed`, `competitorArenaSummary`. |
| Evidence class | source-verified, plus one committed-artifact schema check. |

## Detail

The identity surface is complete: one registry entry, correct phase and domain, provider-visible, with a schema that can express every handler argument that matters (including `bookOnly`, `boundaryId`, `grade`, `cancellationPct` and `rateCentsPerAcre` through the generated fallback table). The `hauling` id is used consistently by the pool, peak, base-rate and label tables, and the tool maps it to the `haul` operation.

Two Low drifts are recorded (HL-L1): `machinery.ts` re-declares the service list and labels instead of importing `CONTRACTOR_SERVICE_IDS`/`CONTRACTOR_SERVICE_LABELS`; and `PUBLISHED_CONTRACTOR_SERVICES` omits `baling` and `drill` even though `get_shared_market` defaults to `drill`, so the default detailed block cannot be requested explicitly and baling cannot be selected at all.

## Findings raised

- HL-L1 (Low) — duplicated service/label authorities and an incomplete shared-market enum. See [findings-and-fixes.md](findings-and-fixes.md#hl-l1).
