# Stage 01 — Identity, service ID and discovery

**Stage verdict:** Partial (source-verified). Service identity and discovery are
fully wired; a published-quote/pricing parity defect (CB-AUD-01) and a
private anchor/doc drift (CB-AUD-07) remain.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `src/farmbench/engine/contractor-capacity.ts#ContractorService` includes `baling`; `#CONTRACTOR_SERVICE_IDS` includes it; `#CONTRACTOR_SERVICE_LABELS.baling = 'Custom baling'`; `#BASE_RATE_CENTS.baling = 1400`; `#PEAK_WEEK.baling = 24`; `#SEASON_SPREAD_WEEKS = 3`; `#BASE_POOL_CREW_DAYS.baling = 30`. `src/farmbench/tools/registry/machinery/hire-contractor.ts` maps `baling -> 'bale_straw'` (opMap). | source-verified |
| Exposed (registry) | `hireContractorToolEntry` (`order:72`, `domain:'machinery'`, `phase:'M/A/E'`, `available: externalLaborAllowed`), `getContractorMarketToolEntry` (`order:71.9`, `phase:'*'`); `get_machinery_status` (`order:43`, `phase:'*'`); `cancel_contractor_booking` (`order:72.5`, `phase:'M/A/E'`). Each appears once in `src/farmbench/tools/registry/machinery.ts`. | source-verified |
| Exposed (schema) | `src/farmbench/tools/registry.ts#withRequiredArgs` + `fallbackArgKeysFor('hire_contractor')` project the closed schema; `input-schema-fallbacks.json` per-tool list includes `service`, `operation`, `fieldId`, `field_id`, `acres`, `startDay`, `start_day`, `endDay`, `end_day`, `bookOnly`, `book_only`, `boundaryId`, `boundary_id`, `grade`, `cancellationPct`, `cancellation_pct`, `rateCentsPerAcre`, `lotId`, `lot_id`, `bushels`, `dest`, `cropId`, `seedUnits`, `seedUnit`. `REQUIRED_TOOL_ARGS.hire_contractor` requires `service|operation` and `fieldId|field_id`; `additionalProperties:false`. | source-verified |
| Exposed (schema read) | `get_contractor_market` returns `{firstWeek, weekCount:8, quotes:[{service,label,weeks,nextWeekWithCapacity}], contractorScore, cancellationPct}`; `get_machinery_status` returns `contractor:{weekIndex, quotes:[...weeks...]}` with `weeks` and `nextAvailableWeek`. | source-verified |
| Reachable | `availableToolsForState` hides `hire_contractor` when `!externalLaborAllowed(state)`; dispatcher additionally returns `EXTERNAL_LABOR_DISABLED` for `EXTERNAL_LABOR_GATED_TOOLS`; no prerequisite domain on `hire_contractor`; phase lock is M/A/E (`isToolAvailableInPhase` → `PHASE_NOT_ALLOWED`). | source-verified |
| Observable | `get_shared_market` returns `contractorSource` (`npc_arena` when `state.competitors.competitors.length > 0`, else `seeded_regional_market`) and an 8-week `contractor.weeks` strip. `get_competitors` returns `contractorCapacity` over `PUBLISHED_CONTRACTOR_SERVICES` (includes `baling`). | source-verified |
| Repeatable | `contractorPoolCrewDays` / `contractorBookedShare` are seeded on `(yearIndex, weekIndex, service)`; `contractorWeekQuote` passes `yearIndex`. | source-verified |
| Settled | n/a for discovery. | — |

## Trace

1. **Service constants** — `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS`
   (`baling: 1400`), `#PEAK_WEEK` (`baling: 24`), `#SEASON_SPREAD_WEEKS` (`3`),
   `#BASE_POOL_CREW_DAYS` (`baling: 30`), `#CONTRACTOR_SERVICE_IDS` (`baling`),
   `CONTRACTOR_SERVICE_LABELS` (`Custom baling`). `CONTRACTOR_SERVICE_FOR_OPERATION`
   has no `bale_straw` entry (CB-AUD-06).
2. **Registry exposure** — `src/farmbench/tools/registry.ts` spreads
   `machineryToolEntries`; `hireContractorToolEntry` is defined in
   `src/farmbench/tools/registry/machinery/hire-contractor.ts`; the market
   read tool is built in `src/farmbench/tools/registry/machinery.ts`; the
   machinery status tool invokes `contractorMarketView(state, seed, 8)`.
   There is exactly one entry for `hire_contractor`, `get_contractor_market`,
   `get_machinery_status` and `cancel_contractor_booking`.
3. **Provider-visible path** — `providerVisibleTools()` filters
   `TOOL_REGISTRY` with `isAgentAdmitted`; `exportToolSchemas()` maps those
   tools to JSON Schema descriptors. `hire_contractor` has no explicit
   `inputSchema`; its closed fallback schema is generated from the fallback
   arg surface and `withRequiredArgs`.
4. **Availability** — `availableToolsForState` checks
   `externalLaborAllowed(state)` for `hire_contractor`. The dispatcher also
   rejects `EXTERNAL_LABOR_DISABLED`. `phase: 'M/A/E'` is enforced by
   `isToolAvailableInPhase`.
5. **Market discovery** — `get_machinery_status` calls
   `contractorMarketView` and returns each service row with `weeks` and
   `nextAvailableWeek`; `get_contractor_market` returns `weekCount: 8`,
   labels, `nextWeekWithCapacity`, `contractorScore`, and `cancellationPct`.
   `get_shared_market` (`sharedMarketReport` in
   `src/farmbench/tools/registry/foundation.ts`) publishes `contractorSource`
   and the 8-week strip.
6. **Economic authority** — `contractorRate` in
   `src/farmbench/engine/commercial-helpers.ts` is the single rate curve; the
   `contractorMarketView` recomputes `quotedRateCents` from the *adjusted*
   remaining capacity, while `bookContractor` prices from the seeded quote
   (CB-AUD-01, see Stage 05).

## Findings escalated

- CB-AUD-01 (Medium): published market quote uses adjusted remaining capacity,
  hire charges seed-only quote.
- CB-AUD-06 (Low): `CONTRACTOR_SERVICE_FOR_OPERATION` lacks `bale_straw`.
- CB-AUD-07 (Low): `CONTRACTOR_SERVICES` is private; `lat.md` and observation
  type omit baling details.

## Next enabling tool

The discovery path names `hire_contractor` for the booking and
`manage_forage` for the actual hay operation; the exact contradiction in the
baling quote row is CB-AUD-09.
