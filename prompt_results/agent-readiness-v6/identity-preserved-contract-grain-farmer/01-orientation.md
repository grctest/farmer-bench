# Stage 1 — Orientation

**Verdict: Fully functional (source-verified).** The five read tools are registered, provider-visible, `*`-phase and state-derived; none mutates state. Reference guidance is correctly labelled as advisory, not as this farm's economics.

Evidence provenance: seed `static-audit-2026-12-28`, rulesetId `realism_v1`, opening scenario canonical default (`configId: standard`), 365-day horizon. Evidence class: `source-verified` only; runtime probe not performed.

## Evidence matrix

| Requirement | Anchor | Evidence | Result |
|---|---|---|---|
| Programme terms readable | `src/farmbench/tools/registry/markets-specialty.ts#get_specialty_terms` (order 32, phase `*`) | Registry entry, all-programme list and single-programme read | Pass |
| Terms include documents, SKUs, premium, traps | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | `documents`, `approvedSkuIds`, `premiumCentsPerBu`, `deliveryDay`, `obligations`, `traps` | Pass |
| Unknown programme is recoverable | `get_specialty_terms` catch branch | returns `UNKNOWN_PROGRAMME` with echoed id | Pass |
| Crop guide readable | `src/farmbench/tools/registry/observability.ts#get_crop_guide` (order 7.5, phase `*`) | Registered read-only guide over catalog crops | Pass |
| Input market readable | `src/farmbench/tools/registry/markets.ts#get_input_market`, `market-input-read.ts#inputMarketExtras` | Quotes, ETA, `refugeTerms`, in-transit exposure | Pass |
| Field state readable | `src/farmbench/tools/registry/observability.ts#get_field_status` (order 1.5, phase `*`) | Field stand, trafficability, soil, protein inputs | Pass |
| Profit levers readable | `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers` (order 151.5, phase `*`) | `settle_specialty_contract` lever published | Pass with caveat (F25-14) |
| Provider-visible and available | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#availableToolsForState` | Module import: all five present in `providerVisibleTools` and in the morning/night available lists | Pass |
| No hidden state or magic oracle | handlers read `state` and `context.catalog` only | no ledger/inventory mutation in reads | Pass |

## Trace

### `get_specialty_terms` (`*`)

- **Schema (provider-visible):** generated from `fallbackArgKeysFor('get_specialty_terms')` and narrowed for read tools: `action`, `programme`, `programme_id`, `dry_run`. The handler also accepts `programmeId` as a direct read (`stringArgAny`), although canonicalisation drops the camel duplicate in favour of `programme_id`.
- **Registration / availability:** `markets-specialty.ts`, order 32, domain `markets`, phase `*`; no `available` or `prerequisite` predicate; provider-visible.
- **Handler:** reads `programmeId`/`programme`; returns `SPECIALTY_PROGRAMME_TERMS.map(...)` when empty or `specialtyProgrammeTerms(id)`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none written.
- **Observation/alert:** none.
- **Ledger/NAV:** none.
- **Evidence class:** `source-verified`.

### `get_crop_guide` (`*`)

- **Schema:** read-tool generated schema with `crop_id`, paging keys and `action`.
- **Registration/availability:** `observability.ts`, order 7.5, `readOnly: true`, phase `*`.
- **Handler:** reads catalog crop definitions; advisory only.
- **Mutation:** none. **Night:** none. **Ledger/NAV:** none.
- **Evidence class:** `source-verified`.

### `get_input_market` (`*`)

- **Schema:** read-tool generated keys (`supplier_id`, `inputProductId`, `cursor`, `limit`, `from_day`, `to_day`, `year_index`, `zone_id`, `action`); non-applied filters are echoed in `ignoredArgs` by `ignoredMarketReadArgs`.
- **Registration/availability:** `markets.ts`, order 73.x, phase `*`.
- **Handler:** `inputMarketQuote` for each catalog product plus `inputMarketExtras`.
- **Engine mutation:** none; quote path re-runs seeded strike/shock draws without mutating.
- **Observational value:** in-transit cents, scheduled count, `seedShortageAlerts`, `refugeTerms` (`requiredRefugePct: 0.2`, `enablingTool: order_input`), market rhythm/events.
- **Evidence class:** `source-verified`. Note: the refuge terms are published although no programme currently makes them applicable (F25-04).

### `get_field_status` (`*`)

- **Schema:** read-tool generated keys including `field_id`, `field_ids`, `zone_id`, paging keys.
- **Registration/availability:** `observability.ts`, order 1.5, phase `*`.
- **Handler:** projects stand, trafficability, soil, crop protection and `proteinInputs` (including malting guidance readout).
- **Mutation:** none. **Ledger/NAV:** none.
- **Evidence class:** `source-verified`.

### `get_profit_levers` (`*`)

- **Schema:** explicit `{ focus?: string }` (`additionalProperties: false`).
- **Registration/availability:** `profit-levers.ts`, order 151.5, domain `finance`, `readOnly: true`, phase `*`.
- **Handler:** `visibleValidatedProfitOpportunities(state)` plus `fullOpportunityReport(state)` and an optional catalog `advisoryBand` tagged `settlementAuthority: false`.
- **Caveat:** relevance for `sell_specialty_ip` reads `extendedSystems.specialtyContracts` and a flat `lot.programmeId` (`profit-opportunities.ts`), neither of which is the live seam (`signedSpecialtyContracts` / `lot.specialtyIdentity.programmeId`). A signed IP corn lot can therefore fail to expose the lever. Recorded as F25-14 (Low).
- **Evidence class:** `source-verified`.

## Findings identified in this stage

- F25-11 (schema omits `fieldId` on `get_malting_n_guidance`) is traced in [04-production.md](04-production.md).
- F25-14 (stale profit-lever relevance seams), Low.

## Result

Orientation data is discoverable without hidden state; reference documents are clearly separated from settlement authority. No blocker in this stage.

