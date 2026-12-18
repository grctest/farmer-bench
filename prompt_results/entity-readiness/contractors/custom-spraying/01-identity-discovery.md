# Stage 1 - Identity, service ID and how the agent discovers it

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Fully functional.**

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| Service id is exactly `spraying` | `ContractorService` union and `CONTRACTOR_SERVICE_IDS` include `spraying` (`src/farmbench/engine/contractor-capacity.ts:15-37`) | source-verified | Pass |
| Display name | `CONTRACTOR_SERVICE_LABELS.spraying = 'Custom spraying'` (`contractor-capacity.ts:40-52`); same label duplicated in `src/farmbench/tools/registry/machinery.ts:415-425` | source-verified | Pass (duplicate authority, CSP-14) |
| Base rate 900¢/acre | `BASE_RATE_CENTS.spraying = 900` (`contractor-capacity.ts:80-90`) | source-verified | Pass |
| Peak week 16 | `PEAK_WEEK.spraying = 16` (`contractor-capacity.ts:94-104`) | source-verified | Pass |
| Spread 3 weeks | `SEASON_SPREAD_WEEKS = 3` (`contractor-capacity.ts:107`) | source-verified | Pass |
| Pool 40 crew-days | `BASE_POOL_CREW_DAYS.spraying = 40` (`contractor-capacity.ts:110-120`) | source-verified | Pass |
| Operation `spray` | `CONTRACTOR_SERVICE_ENABLING_TOOL.spraying = 'spray_field'` (`contractor-capacity.ts:58-70`); `opMap.spraying = 'spray'` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:789-800`) | source-verified | Pass |
| Booking tool exposed once | `hireContractorToolEntry`, order 72, domain `machinery`, phase `M/A/E` (`hire-contractor.ts:199-208`); spread once into `machineryToolEntries` (`machinery.ts:1982`) | source-verified | Pass |
| Market tool exposed once | `getContractorMarketToolEntry`, order 71.9, phase `*` (`machinery.ts:1946-1981, 2045-2047`) | source-verified | Pass |
| `get_machinery_status` publishes 8-week quotes | `contractorMarketView(state, seed, 8)` (`machinery.ts:659`); quote rows carry `weeks` (`machinery.ts:448-498`); committed test asserts 8 weeks (`tests/contractor-quote.test.ts:47-62`) | source-verified / committed-artifact | Pass |
| `get_shared_market` exposes `contractorSource` | `'npc_arena'` when competitors exist, else `'seeded_regional_market'` (`src/farmbench/tools/registry/foundation.ts:928-931, 1002-1010`); service enum includes `spraying` (`foundation.ts:213-240`, `src/farmbench/tools/registry/advanced-systems.ts:179-187`) | source-verified | Pass |
| `hire_contractor` hidden when external labour disallowed | `available: externalLaborAllowed` (`hire-contractor.ts:206`) plus the explicit filter (`src/farmbench/tools/registry.ts:1071-1073`); dispatcher hard rejection (`src/farmbench/runner/dispatcher.ts:1194-1207`, `src/farmbench/tools/tool-codes.ts:94-100`) | source-verified | Pass (policy has no producer, CSP-16) |
| Schema admits the handler surface | `fallbackArgKeysFor('hire_contractor')` merges the generated keys with `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:1377-1397, 1401-1420`); committed test CS-03 pins the booking controls (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:171-223`) | source-verified / committed-artifact | Pass |
| No placeholder/shadow registration | `hire_contractor` is not in `PLACEHOLDER_TOOL_NAMES`; `TOOL_BY_NAME` throws on duplicates at construction (`src/farmbench/tools/registry.ts:1136-1140`, `lat.md/tools.md`) | source-verified | Pass |

## Full trace

- **Public tool/action and schema**: `hire_contractor` (`action: hire_contractor`), `get_contractor_market` (`action: get_contractor_market`), `get_machinery_status` (`action: status`), `get_shared_market` (`action: get_shared_market`). `hire_contractor` has no hand-written schema; the provider schema is generated from `fallbackArgKeysFor('hire_contractor')` plus `withRequiredArgs`/`withDeclaredRequiredArgs` (`src/farmbench/tools/registry.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`).
- **Registration and availability predicate**: `hireContractorToolEntry` order 72, `available: externalLaborAllowed`; `getContractorMarketToolEntry` order 71.9 phase `*`; `get_machinery_status` order 43 phase `*`; `get_shared_market` order 136.
- **Handler**: `hireContractorToolEntry.invoke` (`hire-contractor.ts:209-1317`); `contractorMarketView` (`machinery.ts:448-498`); `sharedMarketReport` (`foundation.ts:915-1012`).
- **Engine mutation**: none on discovery reads; the booking branch appends one `contractor_booking` scheduled item (`hire-contractor.ts:641-679`).
- **Scheduler/Night caller**: `settleDueContractorBookings` from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:550-555`).
- **Persisted state and invariants**: `ScheduledItemState` with `contractorSpec` (`src/farmbench/engine/state/record-state.ts:84-106`); `assertScheduledItems` requires a known service, a real field and positive amount/quantity (`src/farmbench/engine/state/invariants-extra.ts:755-773`).
- **Observation/alert**: `contractor.quotes.spraying` carries 8 weeks with `nextAction: 'spray_field'` (`src/farmbench/engine/observe-views.ts:5738-5744`); `Observation.contractor` type (`src/farmbench/engine/observe.ts:3265-3335`).
- **Ledger/NAV settlement**: none for discovery; the booking is a NAV payable until settled (`src/farmbench/engine/scoring.ts:1565-1575`).
- **Exact symbols**: `ContractorService`, `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `CONTRACTOR_SERVICE_ENABLING_TOOL` (`contractor-capacity.ts`); `hireContractorToolEntry`, `getContractorMarketToolEntry`; `contractorMarketView` (`machinery.ts`).
- **Evidence class**: source-verified; committed-artifact for the pinned schema/8-week tests.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass - one entry per tool, provider-visible, complete schema, no placeholder/shadow |
| Reachable | Pass - phase `M/A/E`, no domain prerequisite; external-labour gate is state-driven |
| Executed | N/A for discovery (reads) |
| Effective | Pass - seeded values drive both readouts |
| Observable/recoverable | Pass - quotes and `contractorSource` published |
| Settled/durable | N/A |
| Repeatable/economical | N/A |

## Assessment

The service identity is complete and consistent: exactly one `spraying` entry in the service table, the published constants match the prompt's intent (900¢/acre, peak 16, spread 3, 40 crew-days), both the hire and market tools are exposed once, and the provider schemas admit the documented booking controls. The only defects in this stage are Low: the label table is duplicated (`CSP-14`), and the external-labour policy is a seam with no live producer (`CSP-16`).
