# Stage 1 — Orientation

Horizon 365 days; seed/ruleset/scenario: not re-probed. Evidence: **source-verified**.

Dispatcher spine (all stages): `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `#providerVisibleTools` (non-placeholder) → `#exportToolSchemas` → `#availableToolsForState` → `src/farmbench/runner/tool-validation.ts#validateToolArgs` → `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` → `src/farmbench/runner/dispatcher.ts#invokeTool`.

## Evidence matrix

| Tool / schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_contractor_market` (`*`) | `machinery.ts:1918`, phase `*` | `contractorMarketView` projection: 8 weeks capacity/rates, `nextWeekWithCapacity`, `contractorScore`, `cancellationPct` (25%) | none (read) | n/a | none | response only; `buildObservation` exposes contractorScore/band (observe.ts:2428) but **no custom-job offers/deadlines** (grep: offers only via quote tool) | none | `src/farmbench/tools/registry/machinery.ts#get_contractor_market`; `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote` | source-verified | Partial |
| `quote_custom_job` (`M/A/E`) | `market-channels.ts:1227`, **no hand-written `inputSchema`** (generated fallback) | `quoteCustomJob`: published offers + derived owner hours + contractor standing + accepted flag | none | n/a | reads `customJobMarket` seam | offers listed only here (not observation) | none | `src/farmbench/engine/custom-job-market.ts#quoteCustomJob`, `#publishedCustomJobOffers`, `#customJobOwnerHours` | source-verified | Partial (F26-02) |
| `get_reputation` (`*`) | `community.ts:406`; schema keys via `COMMUNITY_COUNTERPARTY_ARG_KEYS`/`CROSS_CUTTING_HANDLER_ARG_KEYS` in `input-schema-fallbacks.ts` | counterparty read | none | n/a | reads reputation graph | response | none | `src/farmbench/engine/reputation.ts#getCounterpartyReputation` | source-verified (existence) | Pass |
| `get_community` (`*`) | `community.ts:475` | community report | none | n/a | reads neighbour standing | response | none | `src/farmbench/engine/community.ts#communityReport` | source-verified (existence) | Pass |
| `get_machinery_status` (`*`) | `machinery.ts:632` | fleet read | none | n/a | reads machinery | response | none | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` | source-verified (existence) | Pass |
| `get_profit_levers` (`*`) | `profit-levers.ts:21` | advisory | none | n/a | none | reference guidance | none | `src/farmbench/tools/registry/profit-levers.ts` | source-verified; economics **committed-artifact** (README) | Pass (advisory) |

## Notes

- `publishedCustomJobOffers` derives neighbour offers deterministically (farm/coop neighbours, alternating `custom_harvest`/`custom_tillage`, rate 4000+(i%4)*500¢, units 2+(i%3), deadline clock.day+7+(i%5)) — deadlines are **relative to the current clock every call**, so they never expire (Stage 4/5, F26-03). Posted offers (`custom_offer:` seam entries) get deadline clock.day+7 likewise.
- No observation surface lists open custom offers or their deadlines; an agent must poll `quote_custom_job` with no offerId. Material friction, not a blocker.

## Verdict

**Partially functional.** Discovery tools exist and are provider-visible; offer deadlines are rolling/non-expiring and absent from observation.
