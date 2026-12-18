# Stage 2 — Slice inventory

**Question:** enumerate every `Observation` field and compare it with the
actionable state fields that exist in `FarmState`.

**Verdict:** the interface is broad and every top-level field has a producer,
but several actionable slices are incomplete or silently truncated
(OBS-01, OBS-02, OBS-03, OBS-04, OBS-05, OBS-11, OBS-12, OBS-13).

## Method

`src/farmbench/engine/observe.ts#Observation` spans roughly 770 lines. I
extracted its 79 top-level members mechanically and checked each against the
`buildObservation` return (`observe.ts`) plus the `buildObservationContext` /
`buildObservationTail` returns (`observe-views.ts`). Every member is assigned;
only `observability` is not assigned by `buildObservation` itself, and
`src/farmbench/runner/observability.ts#applyObservability` adds it at the
provider boundary.

Legend for the table:

- **A+** actionable and carries an enabling-tool hint
- **A±** actionable, only some sub-entries carry a hint
- **A−** actionable, no enabling-tool hint on the slice
- **I** informational (counts, disclosures, context)
- **C** conditional enterprise slice (appears only once its seam exists)

## The 79 top-level fields

| Field | Source | Class | Note |
| --- | --- | --- | --- |
| `yearIndex`, `day`, `phase`, `tick`, `date` | `state.clock` | I | Clock identity. |
| `cashCents` | `state.finance.cashCents` | I | Duplicated at `finance.cashCents`. |
| `opportunities` | `profit-opportunities.ts` | A+ | Capped at 8, each names `tool` + `enablingTool`. Full list via `get_profit_levers`. |
| `sales` | `buildSalesObservationSlices` | A± | Rich per-slice hints, but silently pruned/truncated (OBS-01). |
| `welfareCertification` | certification seam | C, A− | Terms and per-herd scores, no enabling tool (stage 6 table). |
| `grassFedCertification` | certification seam | C, A− | Records and pasture, no enabling tool. |
| `parlourCrew` | dairy herds | A+ | Per-row `enablingTool`; ships undeclared `mastitisCases` (OBS-13). |
| `flowerEnterprise` | flower budget | C, A± | Docs say the view publishes enabling tools. |
| `domains` | `activeDomains` | I | Eight tool domains only (OBS-14). |
| `capabilities` | `domainCapabilityMap` | I | Seven rows, no `farm`/`bees` (OBS-14). |
| `systems` | session/derived | I | Real system list when the dispatcher supplies it. |
| `carryover` | paused/overdue orders | A− | Per-order ages; remedy lives in `alerts`. |
| `manureReadiness` | MMP/storage/records | A± | MMP, storage, applications carry tools; windrows do not. |
| `lender` | lender state | A+ | `enablingTool` + `payoffEnablingTool`. |
| `farmPlan` | filed plan | I | The plan record itself. |
| `lineage` | value-added/postharvest | I | Source/output lot links. |
| `capacity` | scheduler capacity | A− | No tool hint; ships undeclared `serviceableTrucks` (OBS-13). |
| `allowExternalLabor` | run policy | I | |
| `rounds` | prompt options | I | Tool path never supplies it (OBS-16). |
| `crewHired` | labour | I | |
| `crewHint` | `crewStrategyHint` | A− | Free text, not a structured tool reference. |
| `fieldCount`, `workOrderCount`, `noticeCount` | derived | I | |
| `settlementBasis` | build | I | Advisory/persisted id disclosure. |
| `advisoryProjection` | build | I | Advisory label disclosure. |
| `notices` | state + cold-exposure | A± | Actionable-first, capped at 100, drops disclosed. |
| `noticesDropped` | build | I | |
| `actionableNotices` | build | I | Count before the cap. |
| `storage` | `grainStorageView` | A± | Structure/lot hints; 25-row caps and alias leak (OBS-11, OBS-12). |
| `tmrMixing` | TMR lots | A+ | `enablingTool: mix_tmr`. |
| `workOrderIds` | work orders | I | |
| `cashFlow` | `upcomingObligationItems` | A− | No tool, no item ids (OBS-04). |
| `pendingInputs` | `state.scheduled` | A− | No id, no tool (OBS-03). |
| `finance` | finance + NAV | A− | No NAV basis (OBS-05); no credit tool hint. |
| `fields` | field blocks | A± | Nested hints (`weatherOutlook`, `waterBudget`, `weedControl`, `limeAdvice`, …). |
| `herds` | herd blocks | A± | Nested hints (`eggLay`, `flock`, …); withdrawal has no hint. |
| `poultryNextActions` | poultry | C, A± | Merged into alerts in the tail. |
| `speciesChoreView` | species chores | C, A+ | Rows carry `requires` + `enablingTool`. |
| `perennialPayback` | perennial blocks | A± | Alert rows. |
| `apiary` | colonies | C, A± | Taint/hold hints only; mite, feed, split, harvest have none. |
| `ponds` | aquaculture | C, A− | No tool hint for aerate/treat/harvest. |
| `coop` | co-op seam | C, A+ | `enablingTool` + `prerequisite`. |
| `reputation` | reputation state | I | |
| `regulatorStanding` | compliance | A+ | `nextEnablingTool`. |
| `info` | info network | C, A+ | Slice + per-entry hints. |
| `marketReport` | market rhythm | C, A+ | `enablingTool`. |
| `v6` | many seams | A± | Mixed readouts, many per-entry hints. |
| `catalogues` | beneficial catalogue | A+ | `enablingTool`. |
| `wildlife` | wildlife catalogue | A+ | `enablingTool`. |
| `diversified` | diversified seam | C, A− | Counts only. |
| `weather` | weather view | A± | Work-window status/code; no tool field on the row. |
| `climate` | climate state | I | |
| `infrastructure` | asset/infrastructure view | A± | Machines/structures carry hints; power, gates, winterisation do not. |
| `externalities` | community/incidents | A± | Incident rows carry `remainingActions`, not a tool. |
| `contractor` | contractor state | A± | Bookings carry `enablingTool`/`nextEnablingTool`. |
| `readiness` | labour + herd care | A± | `herdCare` one tool (OBS-02); `crew` no row tool (OBS-09). |
| `foremanAllowlist` | delegation | I | |
| `foremanBlockedOperations` | delegation | I | |
| `taskKindMinSkill` | task specs | I | |
| `reviewBacklog` | critical unreviewed | A− | Task ids only; alert names `get_task_queue`. |
| `owner` | wellbeing + hours | A± | Status only; declared capability fields are dead (OBS-13). |
| `valueAdded` | value-added seam | C, A± | Status projection. |
| `tax` | tax position | A− | No hint to `file_tax_return`/`pay_estimated_tax`. |
| `labourComplianceView` | labour compliance | A+ | `enablingTool`. |
| `labourReserveView` | labour reserve | A+ | `enablingTool`. |
| `protected` | greenhouse | C, I | Counts/ids. |
| `postharvest` | lines/graded lots | C, A± | Graded lots carry `enablingTool`. |
| `transplants` | nursery | C, A− | Batch counts only. |
| `workOrders` | work orders | A− | No per-order tool field; `alerts` covers paused/queued/proposed. |
| `alerts` | many sources | A± | `enablingTool` optional; active-event alerts have none. |
| `deadlines` | obligations/scheduled/named | A± | `enablingTool` optional. |
| `yesterday` | previous day result | I | |
| `activity` | postings/events/transcript | I | |
| `observability` | `applyObservability` | I | Not set by `buildObservation`. |

## FarmState coverage comparison

`FarmState` is `FarmCore & Partial<ExtendedFarmSystems>`
(`src/farmbench/engine/state/types.ts#FarmState`). At the group level:

| FarmState group | Reaches the observation as | Verdict |
| --- | --- | --- |
| `clock` | every clock field + `date` | Complete |
| `fields` | `fields[]` with zones, soil, stand, water, pests, weather, per-field decision projections | Complete at the group level |
| `livestock` | `herds[]`, `readiness.herdCare`, `parlourCrew`, `speciesChoreView`, `poultryNextActions` | Partial: care ages and per-reason timing collapse (OBS-02) |
| `apiary` | `apiary[]` | Partial: only some entries name a tool |
| `finance`, `ledger` | `finance`, `cashCents`, `activity.postings` | Partial: NAV basis lost (OBS-05); only today's postings |
| `market` | quotes inside `sales`, `weather`, `marketReport` | Compact-by-design: no price board (use `get_market_prices`) |
| `land`, `leases` | `sales.assetSales`, `deadlines`, `cashFlow` | Compact-by-design: no parcel/lease list |
| `machinery`, `structures` | `infrastructure`, `storage`, `sales.assetSales` | Partial: fuel per machine not surfaced here (in `v6.fuel`) |
| `inventory` | `storage.lots`, `sales.saleableLots`, `tmrMixing`, `v6.fuel` | Partial and capped (OBS-01, OBS-11) |
| `scheduled` | `pendingInputs`, `deadlines`, `contractor.bookings`, `cashFlow` | Partial: only input deliveries lose their ids (OBS-03) |
| `obligations` | `deadlines`, `cashFlow`, `yesterday.dueYesterday` | Totals only (OBS-04) |
| `programs` | `sales.programHints`, `regulatorStanding`, deadlines | Partial |
| `notices` | `notices` | Complete with cap disclosure |
| `events` | `alerts` (active) and `activity.events` | Partial: active-event alerts carry no tool |
| `workOrders` | `workOrders`, `workOrderIds`, `capacity`, `carryover`, `alerts` | Complete for the decision loop |
| `extendedSystems.*` | one conditional slice per seam where one exists | Incomplete inventory in `domains` (OBS-14) |

## Findings

- **OBS-01 (Critical)** sales pruning/truncation.
- **OBS-02 (High)** herd-care readiness collapse.
- **OBS-03 (High)** pending inputs without ids.
- **OBS-04 (Medium)** cash-flow slice without tool or items.
- **OBS-05 (Medium)** NAV basis dropped.
- **OBS-11 (Medium)** storage caps.
- **OBS-12 (Medium)** storage alias.
- **OBS-13 (Low)** interface drift.

## What works

- Every declared top-level field except `observability` has a live producer;
  no field is permanently empty by construction.
- Advisory and persisted ids are disclosed (`settlementBasis`,
  `advisoryProjection`) and asserted disjoint for forecast-typed values.
- Compact-by-design omissions (market board, parcel list, full inventory) are
  reachable through named read tools, so they are not dead ends.
