# 01 Orientation

Stage tools: `get_contractor_market` (`*`), `quote_custom_job` (`M/A/E`), `get_reputation` (`*`), `get_community` (`*`), `get_machinery_status` (`*`), `get_profit_levers` (`*`).

## Context record

- Evidence re-derived: 2026-12-28 (source-only).
- Seed: not re-probed. Code default seed is `farmbench` (`customJobFieldEffect` fallback and every `context?.seed ?? 'farmbench'` caller); the shipped persona scenario uses seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1` — the only value of `RulesetId` (`src/farmbench/engine/state/advanced-systems-state.ts:18`).
- Opening scenario: `custom-hire-operator-year` (`src/farmbench/runner/scenario-library.ts:93-101`, driver `custom_hire_year`, days 365, difficulty `standard`).
- Horizon: 365 days × 4 phases (`morning`/`afternoon`/`evening`/`night`).
- Evidence classes: all statements in this file are **source-verified** unless marked `runtime-probed` (none) or `committed-artifact` (none).

## Exposure trace

| Tool | phase | domain | registry | availability predicate | schema admission |
|---|---|---|---|---|---|
| `get_contractor_market` | `*` | `machinery` | `tools/registry/machinery.ts:2081` (`getContractorMarketToolEntry`) | none (always admitted to the phase) | generated fallback; 8 props; read-only |
| `quote_custom_job` | `M/A/E` | `markets` | `tools/registry/market-channels.ts:1517` | none | generated fallback (`input-schema-fallbacks.json`); 28 props incl. `offer_id`/`id`; no `inputSchema` declared, no `readOnly` flag |
| `get_reputation` | `*` | `community` | `tools/registry/community.ts:428` | none | generated fallback; 13 props |
| `get_community` | `*` | `community` | `tools/registry/community.ts:497` | none | generated fallback; 9 props |
| `get_machinery_status` | `*` | `machinery` | `tools/registry/machinery.ts:645` | none | generated fallback; 10 props |
| `get_profit_levers` | `*` | `finance` | `tools/registry/profit-levers.ts:21` | none | hand-written closed schema (`focus`); `readOnly: true` |

`TOOL_REGISTRY` module evaluation on 2026-12-28 (source-verified, no dispatcher probe): 526 registered tools, 0 duplicate names; all six tools are non-placeholder and `agentSafe !== false`, so `providerVisibleTools()` admits them. `availableToolsForState` applies only phase + `available`/`prerequisite`/`LIVESTOCK_ONLY` gates (`src/farmbench/tools/registry.ts:1092-1139`); none of these six carry an `available` or `prerequisite` gate, and none is in `LIVESTOCK_ONLY_TOOLS`, so all six are reachable from the opening state in every declared phase (a fresh farm has zero machinery and zero crops, which does not remove any of them).

Validation path: `invokeTool` (`runner/dispatcher.ts:961`) → phase check (`isToolAvailableInPhase`, `tools/registry-types.ts:152`) → `validateToolArgs` (`runner/tool-validation.ts:252`) → `normalizeToolArgKeys` (`tools/registry-types.ts:354`). Evaluated directly (source-verified): `quote_custom_job` accepts `{offerId}`, `{offer_id}` and `{id}`; the provider-visible schema exposes `offer_id` and `id` (the provider schema is canonicalised to snake_case; camelCase aliases are mirrored by the validation schema).

## Behaviour trace

### `quote_custom_job`

`invoke` (`tools/registry/market-channels.ts:1524`) → `quoteCustomJob(state, offerId)` (`engine/custom-job-market.ts:458`) → `publishedCustomJobOffers(state)` (`engine/custom-job-market.ts:375`).

- Neighbour offers: for each neighbour with `kind` `farm` or `coop` (the catalog ships 3: `neighbour-hansen`, `neighbour-orchard`, `neighbour-coop`), one offer per week for `[currentWeek-1, currentWeek]`; service alternates `custom_harvest`/`custom_tillage`, `rateCents = 4000 + (index % 4) * 500`, `units = 2 + (index % 3)`, deadline = end of that absolute week, `licenceRequired: false`, `source: 'neighbour'`.
- Posted offers: `programsState.applications` entries shaped `custom_offer:<key>:<rate>:<units>:<licence>` validated as positive safe integers; `service: 'custom_work'`, deadline `publishedDeadlineDay(day)` (end of current week), `source: 'posted_offer'`.
- The work site `fieldId` is resolved by `targetFieldForService` (`engine/custom-job-market.ts:351`) from **`state.fields` — the operator's own fields** (first field with a standing crop for `custom_harvest`, else `state.fields[0]`).
- `ownerHours` = `customJobOwnerHours` (`:338`) = `round(units * hoursPerUnit + max(0, offFarmHours))`; published per-unit map `CUSTOM_JOB_HOURS_PER_UNIT` (`:41`).
- No state mutation: handler returns the same `state`, so a quote/read cannot post.

### `get_contractor_market` / `get_machinery_status`

Both use one authority, `contractorMarketView` (`tools/registry/machinery.ts:446`), which builds 8 weekly rows per service from `contractorWeekQuote` (`engine/contractor-capacity.ts:342`) — seeded pool `contractorPoolCrewDays`, seeded NPC demand `contractorBookedShare`, reputation/booking-adjusted capacity `contractorAdjustedRemainingPct`, and physically-capped `contractorAvailableCrewDays`. The farm's own drawdowns come from `bookedCrewDaysForWeek` (`tools/registry/machinery/hire-contractor.ts:119`), which reads both `contractor_booking` scheduled rows and the persisted `hire_contractor_crew:` and `custom_job_crew:` fund markers. The same numbers are also published in `buildObservation`'s `contractor.quotes` block (`engine/observe.ts:~4692`).

### `get_reputation` / `get_community`

`get_reputation` (`tools/registry/community.ts:434-492`) returns the per-counterparty reputation graph, or one counterparty. For `neighbour:<id>` it returns the neighbour record with `score`/`standing` overwritten by `neighbour.standing` (`community.ts:447-466`), so the two tools cannot disagree. `get_community` returns neighbours, bands and complaint counts.

### `get_profit_levers`

`profitLeversToolEntries` → `opportunityAvailabilityReport` → `PROFIT_OPPORTUNITIES` (`engine/profit-opportunities.ts`). The custom-work lever is `id: 'custom_work'` and its `tool` is **`record_ancillary_income`** (`engine/profit-opportunities.ts:305-311`); `quote_custom_job`/`accept_custom_job` never appear in the lever catalog.

## Observations / alerts

- `buildObservation` exposes `contractor.quotes` (spraying, combineHarvest, till, drill), `contractor.contractorScore`, `contractor.npcContractorCapacityPct`, and `externalities.neighbours[].standing`.
- `buildObservation` does **not** expose `publishedCustomJobOffers`, offer deadlines, or accepted custom-job staleness. Grep across `engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts` finds no `custom_job`/`CUSTOM_JOB` surface at all. Discovery depends entirely on the agent calling `quote_custom_job`.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | partial | all six registered once and provider-visible, but `quote_custom_job` has no hand-written schema and no `readOnly: true`; F26-02 reclassified Low (see findings) |
| Reachable | pass | no availability/prerequisite gates; opening state does not remove any of them |
| Executed | pass (read-only paths) | handlers resolve engine authorities; quote does not mutate state |
| Effective | partial | offer terms are state-derived (never caller-priced) **but** the offers point at the operator's own fields and are not published in the observation |
| Observable and recoverable | partial | contractor quotes/reputation visible; custom offers/deadlines invisible except by `quote_custom_job`; no alerts for offers or expiring deadlines |
| Settled and durable | n/a | read-only stage |
| Repeatable and economical | not established | no runtime probe; the shipped `custom_hire_year` driver calls only `get_financial_report` (`runner/lifecycle-drivers.ts:1119`) |

## Stage findings

- **F26-03 (Medium)** — `get_observation` omits the published custom-job offers; `get_profit_levers` points the agent at `record_ancillary_income`, never at `quote_custom_job`/`accept_custom_job`. An agent following only the briefing and lever list never discovers the neighbour-authored market.
- **F26-04 (Medium)** — the shipped `custom-hire-operator-year` scenario's driver (`custom_hire_year`, `runner/lifecycle-drivers.ts:1119-1124`) runs `get_financial_report` only; it never probes any orientation tool, so the scenario cannot establish persona reachability or discoverability.
- **F26-05 (Low)** — `quote_custom_job` is declared `M/A/E`; a read-only offer read is blocked at Night (`PHASE_NOT_ALLOWED`). `accept_custom_job` staying `M/A/E` is reasonable; the quote read is not.

