# Stage 1 — Identity, service ID, and discovery

Verdict: **Partially functional** (service ID and constants are correct; the named market readout does not expose it and no display name exists). Evidence class: **source-verified** throughout; design intent from `lat.md/machinery-labor.md#Contractor capacity` is **committed-artifact** only.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| Service ID is exactly `tiling` | `contractor-capacity.ts#ContractorService` 14–23 (`tiling` at 18); `machinery.ts#CONTRACTOR_SERVICES` 92–102 (`tiling` at 96); `machinery.ts#hire_contractor` `validServices` 953–970 | source-verified | pass |
| `BASE_RATE_CENTS.tiling = 12000` | `contractor-capacity.ts:26–36` (`12_000` at 30) | source-verified | pass |
| `PEAK_WEEK.tiling = 38` | `contractor-capacity.ts:39–49` (`38` at 43) | source-verified | pass |
| `SEASON_SPREAD_WEEKS = 3` | `contractor-capacity.ts:52` | source-verified | pass |
| `BASE_POOL_CREW_DAYS.tiling = 12` | `contractor-capacity.ts:55–65` (`12` at 59) | source-verified | pass |
| Operation `till` | `machinery.ts#hire_contractor` `opMap` 1224–1234 (`tiling: 'till'` at 1228) | source-verified | pass |
| `hireContractorToolEntry` / `getContractorMarketToolEntry` exported | none; inline entries in `machinery.ts#machineryToolEntries` 180 | source-verified | fail (`TDI-L1`) |
| `CONTRACTOR_SERVICES` carries a display name | `machinery.ts:92–102` is a bare `ContractorService[]`; no "Tile drainage installation" string in catalog/tools | source-verified | fail (`TDI-L1`) |
| Exactly one registry entry for hire/market | `registry.ts#TOOL_REGISTRY` 380–429; duplicate-name guard `TOOL_BY_NAME` 432–441 throws on repeats | source-verified | pass |
| Provider-visible | `registry.ts#providerVisibleTools` 520–522 (no placeholder flag on these entries) | source-verified | pass |
| Schema admits all handler args/aliases | `machinery.ts` entries have no hand-written schema → `registry.ts#fallbackInputSchema` 243–256 with keys from `input-schema-fallbacks.json#tools.hire_contractor` (includes `service`, `operation`, `fieldId`, `field_id`, `acres`, `bookOnly`, `book_only`, `startDay`, `start_day`, `endDay`, `end_day`, `rateCentsPerAcre`, `rate`, `cancellationPct`, `cancellation_pct`, `boundaryId`, `boundary_id`, `grade`) | source-verified | pass |
| `get_machinery_status` publishes 8 weeks | `machinery.ts:206–233` (`length: 8` at 208) | source-verified | pass |
| `get_shared_market` exposes capacity + `contractorSource` | `foundation.ts#sharedMarketReport` 612–621 returns only competitor summary; `contractorSource` lives in `advanced-systems.ts#get_competitors` 1780–1813 (`1808–1811`) | source-verified | fail (`TDI-H4`) |
| `contractorSource` market list includes `tiling` | `advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` 111–117 = till/plant/combine_harvest/spraying/hauling — no tiling | source-verified | fail (`TDI-H4`) |
| `hire_contractor` hidden when external labour disallowed | `registry.ts#availableToolsForState` 498–517 (`510–512`); `dispatcher.ts` 966–979 + `tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` 95–100 (`hire_contractor` at 97) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema:** `get_machinery_status` (domain `machinery`, action `status`, phase `*`, order 43, `machinery.ts:181–305`); `get_contractor_market` (action `get_contractor_market`, phase `*`, order 71.9, `machinery.ts:842–884`); `get_shared_market` (domain `competitors`, order 136, `foundation.ts:146–153`); `get_competitors` (domain `competitors`, order 112, `advanced-systems.ts:1780`). Schemas are closed generated fallbacks (`registry.ts:243–256`, `toolViewFor` 539–557, `exportToolSchemas` 586–644).
- **Registration / availability predicate:** `TOOL_REGISTRY` 380–429 sorted by `order`; uniqueness enforced at 432–441; `providerVisibleTools` 520–522; `availableToolsForState` 498–517 gates `hire_contractor` on `externalLaborAllowed` (default true, `labour-management.ts:128`). `get_contractor_market`/`get_machinery_status` are read-only (`toolViewFor` derives `readOnly` from `get_` prefix).
- **Handler:** `machinery.ts:190–303` (`get_machinery_status`), `851–882` (`get_contractor_market`), `foundation.ts:817–819` → `sharedMarketReport` 612–621, `advanced-systems.ts:1790–1813` (`get_competitors`).
- **Engine mutation:** none (all read-only discovery tools). Quote construction calls `contractorWeekQuote` (`contractor-capacity.ts:229–256`) and `contractorAdjustedRemainingPct` (`327–340`).
- **Scheduler/Night caller:** n/a for discovery; capacity state is seeded per call from `context.seed`, not persisted.
- **Persisted state + invariants:** discovery reads `state.scheduled` (`bookedCrewDaysForWeek`, `machinery.ts:105–118`) and `state.competitors` (`foundation.ts:613`); no writes. Global `assertStateInvariants` (`invariants.ts`) runs on ticks, not relevant to these reads.
- **Observation / alert:** `buildObservation` `Observation.contractor` (`observe.ts:1503–1513`, `observe-views.ts:2372–2384`) publishes only booking rows + `npcContractorCapacityPct`; 8-week quotes require an explicit tool call. `profit-opportunities.ts:298–300` advertises `hire_contractor` with `requires: 'cash and an available contractor week'`.
- **Ledger / NAV settlement:** none.
- **Exact source symbols:** listed in matrix.
- **Evidence class:** source-verified; no runtime probe.

## Gates

Exposed **partial** (L1/H4) · Reachable **pass** · Executed **pass (read-only)** · Effective **partial** (discovery omits tiling in one readout) · Observable+recoverable **partial** · Settled+durable **n/a** · Repeatable+economical **pass**.

Findings: `TDI-L1`, `TDI-H4`.
