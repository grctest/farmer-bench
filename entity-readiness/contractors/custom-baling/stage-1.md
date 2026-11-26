# Stage 1 — Identity, service ID and discovery

Persona: seed `farmbench-audit-baling-2026`, `standard` ruleset, default opening, 365-day horizon. All claims below are **source-verified** unless noted; runtime is **not re-probed**.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | one `hire_contractor` + one `get_contractor_market` entry, provider-visible, generated closed schema admits `service`/`operation`/`fieldId`/`acres`/`rateCentsPerAcre`/`startDay`/`bookOnly`/`boundaryId`/`grade`/`cancellationPct` |
| Reachable | Pass | `availableToolsForState` hides `hire_contractor` when `externalLaborAllowed(state) === false`; `get_machinery_status`/`get_contractor_market` are phase `*` |
| Executed | Pass (source) | dispatcher validation/normalization route to the real handler; not runtime-probed |
| Effective | Pass | quotes derive from the published 1400¢/24/3/30 constants |
| Observable + recoverable | Partial | 8-week quote surface exists; `get_contractor_market` uses unadjusted capacity (CB-05) |
| Settled + durable | n/a for identity | — |
| Repeatable + economical | Partial | IDs stable; capacity reads disagree between the two tools |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Service id is exactly `baling` | `src/farmbench/engine/contractor-capacity.ts:19` (`ContractorService` union); `src/farmbench/tools/registry/machinery.ts:97,958` | source-verified | Pass |
| `CONTRACTOR_SERVICES` carries `baling` once | `machinery.ts:92-102` | source-verified | Pass |
| `BASE_RATE_CENTS.baling = 1400` | `contractor-capacity.ts:26-36` (line 31) | source-verified | Pass |
| `PEAK_WEEK.baling = 24` | `contractor-capacity.ts:39-49` (line 44) | source-verified | Pass |
| `SEASON_SPREAD_WEEKS = 3` | `contractor-capacity.ts:52` | source-verified | Pass |
| `BASE_POOL_CREW_DAYS.baling = 30` | `contractor-capacity.ts:55-65` (line 60) | source-verified | Pass |
| Operation `bale_straw` | `machinery.ts:1229` (`opMap.baling = 'bale_straw'`) | source-verified | Pass |
| `hireContractorToolEntry` / `getContractorMarketToolEntry` | `machinery.ts:885-1427` and `843-884` (inline entries, one each) | source-verified | Pass; no shadow registration — `TOOL_BY_NAME` throws on duplicates (`registry.ts:432-441`) |
| 8 weeks of quotes in `get_machinery_status` | `machinery.ts:206-233` (`Array.from({length: 8})` at 208) | source-verified | Pass |
| `get_shared_market` capacity + `contractorSource` | `tools/registry/advanced-systems.ts:1796-1812`; `tools/registry/foundation.ts:817` | source-verified | Pass (`npc_arena` / `seeded_regional_market` at 1808-1811) |
| `hire_contractor` hidden when external labour disallowed | `tools/registry.ts:510-512`; predicate `engine/labour-management.ts:128-130` | source-verified | Pass |
| Schema admits handler args | `tools/input-schema-fallbacks.json` (`hire_contractor` key set); `tools/input-schema-fallbacks.ts:574-590,904-919`; `registry.ts:392-429` | source-verified | Pass (closed generated schema; `additionalProperties:false`) |

## Full trace

- **Public tool/action + schema:** `hire_contractor` (domain `machinery`, action `hire_contractor`, phase `M/A/E`) at `machinery.ts:886-893`; generated closed input schema from `registry.ts:392-397` with keys `{service, operation, fieldId, field_id, acres, rateCentsPerAcre, rate, startDay, start_day, bookOnly, book_only, boundaryId, cancellationPct, cancellation_pct, endDay, end_day, grade, ...}` per `input-schema-fallbacks.json`. `get_contractor_market` (phase `*`) at `machinery.ts:843-850`.
- **Registration/availability predicate:** `TOOL_REGISTRY` built at `registry.ts:380-429`, sorted/deduplicated (`registry.ts:432-441`); `providerVisibleTools` filters placeholders only (`registry.ts:520-522`) — both entries are non-placeholder. `availableToolsForState` (`registry.ts:498-517`) gates `hire_contractor` on `externalLaborAllowed` at 510-512; default `runConfig.allowExternalLabor !== false` (`labour-management.ts:129`) so the tool is reachable in the persona.
- **Handler:** `machinery.ts:894-1425` (hire) and `851-882` (market read).
- **Engine mutation:** identity constants consumed by `contractorWeekQuote` (`contractor-capacity.ts:229-256`) and `contractorRate` (`commercial-helpers.ts:8-18`); no state mutation in read tools.
- **Scheduler/Night caller:** none for identity; quotes are recomputed read-only each call.
- **Persisted state + invariants:** display name/id are code constants, not persisted; `reputation` and `scheduled` are persisted seams (`reputation.ts:119-151`, `invariants.ts:831-832`). No invariant constrains service ids (unnecessary — union is closed).
- **Observation/alert:** `buildObservation` exposes `allowExternalLabor` (`observe.ts:1749`) and `contractor` booking view (`observe-views.ts:2372-2384`); 8-week quotes live in tool output, not `buildObservation`.
- **Ledger/NAV settlement:** none for discovery.
- **Exact source symbols:** listed in the evidence matrix. Evidence class: **source-verified**; CHANGELOG `get_contractor_market` note (`CHANGELOG.md:35`) is **committed-artifact**, not status proof.

## Stage verdict

Identity and single-registration exposure are **source-verified fully functional**. The only discovery defect is CB-05 (two tools disagree on adjusted capacity), carried into stage 11.
