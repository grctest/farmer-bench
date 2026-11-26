# Stage 1 — Identity, service ID and discovery

Stage 1 asks whether `combine_harvest` is exactly one provider-visible registry entry with the published catalog constants, an 8-week quote surface, a shared-market capacity label, and a discovery predicate that agrees with booking. Verdict: **mostly functional with source drift** — identity, constants, uniqueness and the external-labour gate are source-verified, but the charged rate units and the `contractorSource` label placement diverge from the documented surface (CCH-03, CCH-06, CCH-11). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass (with schema caveat) | One `hire_contractor` and one `get_contractor_market` entry; per-tool fallback schema table covers handler args; no placeholder/shadow duplicate |
| Reachable | Pass | `get_machinery_status`/`get_contractor_market` phase `*`; `hire_contractor` phase `M/A/E` and hidden when `externalLaborAllowed` false |
| Executed | Pass | Dispatcher validation → handler reaches quote producers |
| Effective | Partial | Quote math effective; charged per-acre is 10× below the published base (CCH-03) |
| Observable + recoverable | Partial | 8-week quotes exposed by two tools; `contractorSource` label is on `get_competitors`, not `get_shared_market` (CCH-11) |
| Settled + durable | N/A at this stage | Covered in stage 9 |
| Repeatable + economical | Partial | Quote curve repeatable; economics mis-scaled (CCH-03) |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Service ID is exactly `combine_harvest` | `src/farmbench/engine/contractor-capacity.ts#ContractorService:15`; `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES:93` | source-verified | pass |
| E2 | Base rate 3500¢/acre-equivalent | `contractor-capacity.ts#BASE_RATE_CENTS:26-27` | source-verified | pass |
| E3 | Peak week 30 | `contractor-capacity.ts#PEAK_WEEK:39-40` | source-verified | pass |
| E4 | Season spread 3 weeks | `contractor-capacity.ts#SEASON_SPREAD_WEEKS:52` | source-verified | pass |
| E5 | Base pool 24 crew-days | `contractor-capacity.ts#BASE_POOL_CREW_DAYS:55-56` | source-verified | pass |
| E6 | Operation maps to `harvest` on immediate hire | `machinery.ts:1224-1226` | source-verified | pass |
| E7 | Quote/registry exposed once, provider-visible | `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432-441`, `#providerVisibleTools:520`, `#exportToolSchemas:586`; `machinery.ts:844-884`, `885-893` | source-verified | pass |
| E8 | Handler argument surface admitted by exported schema | `tools/input-schema-fallbacks.json` key `tools.hire_contractor`; `input-schema-fallbacks.ts#fallbackArgKeysFor:574-589`; `registry.ts#fallbackInputSchema:243-256` | source-verified | pass |
| E9 | 8 weeks of quotes in `get_machinery_status` | `machinery.ts:205-233` (`Array.from({length: 8})`) | source-verified | pass |
| E10 | 8 weeks of quotes in `get_contractor_market` | `machinery.ts:854-869` (`weekCount = 8`) | source-verified | pass |
| E11 | Shared market capacity + `contractorSource` label | `foundation.ts#sharedMarketReport:612-621` → `competitor-arena.ts#competitorArenaSummary:196-223` (capacity only); `advanced-systems.ts:1808-1811` (`contractorSource`) | source-verified | drift (CCH-11) |
| E12 | Hire hidden when external labour disallowed | `registry.ts#availableToolsForState:498-516` (line 510); `runner/dispatcher.ts:966-979`; `labour-management.ts#externalLaborAllowed:128-130` | source-verified | pass |
| E13 | Charged per-acre equals published curve | `machinery.ts:1111`, `1212` vs `commercial-helpers.ts#contractorRate:16-17` | source-verified | fail (CCH-03) |
| E14 | Quote parity between read tools | `machinery.ts:214-232` (reputation-adjusted) vs `857-867` (raw) | source-verified | fail (CCH-06) |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (`domain: machinery`, `action: status`, phase `*`, generated closed schema via `registry.ts:392-427`, dry-run injected because machinery is in `DRY_RUN_DOMAINS` at `registry.ts:198-209`); `get_contractor_market` (`action: get_contractor_market`, phase `*`); `hire_contractor` (`action: hire_contractor`, phase `M/A/E`, all handler arguments listed in `input-schema-fallbacks.json → tools.hire_contractor`: `service`, `operation`, `fieldId`, `field_id`, `acres`, `startDay`, `start_day`, `endDay`, `end_day`, `bookOnly`, `book_only`, `boundaryId`, `grade`, `rate`, `rateCentsPerAcre`, `cancellationPct`, `cancellation_pct`, plus `dry_run`).
- **Registration / availability predicate.** `machineryToolEntries` is spread once into `orderedTools` (`registry.ts:169`); duplicate names throw at `registry.ts:434-437`; `findTool` resolves at `:471`; provider-visible list excludes only placeholders (`:520-522`); `availableToolsForState` applies `externalLaborAllowed(state)` to `hire_contractor` (`:510`) and the dispatcher repeats the gate as `EXTERNAL_LABOR_DISABLED` (`dispatcher.ts:968-978`).
- **Handler.** `get_machinery_status` builds per-service `contractorWeekQuote` plus `contractorAdjustedRemainingPct` (`machinery.ts:206-233`); `get_contractor_market` builds raw `contractorWeekQuote` rows, score and cancellation pct (`machinery.ts:851-881`); `hire_contractor` resolves `service`/`fieldId` and validates them (`machinery.ts:894-970`).
- **Engine mutation.** None from the two read tools. The quote producers are pure: `contractorPoolCrewDays` (0.85–1.15 draw), `contractorBookedShare` (Gaussian around week 30 / spread 3), `contractorWeekQuote`, `contractorQuotedRateCents` (`contractor-capacity.ts:90-136`, `229-256`, `153-158`).
- **Scheduler / Night caller.** None for discovery; booking settlement is staged in stage 2/9 via `labor-system.ts#runNightDomainPasses:606`.
- **Persisted state + invariants.** `getCounterpartyReputation(state,'contractor').score` read from `state.reputation.counterparties` (`reputation.ts#getCounterpartyReputation:84-92`); state-wide `assertStateInvariants` runs each tick (`tick.ts#runTick:102-104`).
- **Observation / alert.** `buildObservation` exposes `allowExternalLabor`, `contractor.bookings` and `npcContractorCapacityPct` (`observe.ts:1749`, `:1503-1513`; `observe-views.ts:2372-2384`); the `contractorSource` label is published only by `get_competitors` (`advanced-systems.ts:1808-1811`).
- **Ledger / NAV settlement.** No posting on discovery. `contractor_expense` is on the chart of accounts (`ledger.ts:90`) and NAV reads ledger cash in `scoring.ts#computeNav:635-640` / `#scoreFarmRun:813-852`.
- **Exact source symbols.** `contractor-capacity.ts#ContractorService#BASE_RATE_CENTS#PEAK_WEEK#SEASON_SPREAD_WEEKS#BASE_POOL_CREW_DAYS#contractorWeekQuote`; `commercial-helpers.ts#contractorRate`; `tools/registry.ts#TOOL_REGISTRY#TOOL_BY_NAME#availableToolsForState#providerVisibleTools#exportToolSchemas`; `tools/registry/machinery.ts#machineryToolEntries#CONTRACTOR_SERVICES#get_machinery_status#get_contractor_market#hire_contractor`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `engine/labour-management.ts#externalLaborAllowed`.
- **Evidence class.** All source-verified from the current tree. Committed-artifact context only: `lat.md/machinery-labor.md:43-47`, `lat.md/tool-catalog.md:31-35`, `lat.md/tools.md:7-11`. Runtime behavior **not re-probed** (dispatcher probes not authorized).

## Findings

CCH-03 (High), CCH-06 (Medium), CCH-11 (Low). Fixes and regression scenarios are in `findings-and-fixes.md`.
