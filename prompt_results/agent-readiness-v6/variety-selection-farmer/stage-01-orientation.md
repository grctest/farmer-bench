# 1. Orientation

**Scope:** read soil class, compaction, stone load, lime status, water and field history
(`get_field_status`, `*`), the registered ranking (`get_variety_ranking`, `*`) and destination prices
(`get_market_offers`, `*`) before ordering seed.

**Evidence baseline:** `source-verified` (plus one pure schema read); seed none; ruleset `realism_v1`;
opening canonical `buildStartingState`; horizon 365 days. No dispatcher probe.

## Evidence matrix

| Check | Exact symbol / tool | Evidence class | Result |
|---|---|---|---|
| Each orientation tool registered once, provider-visible | `TOOL_REGISTRY`, `providerVisibleTools`, `isAgentAdmitted` | source-verified | Pass — 1 entry each, phase `*`, no `available`/`prerequisite` |
| Phase gate | `isToolAvailableInPhase`, `toolsForPhase` | source-verified | Pass — `*` admitted in M/A/E/N |
| `get_field_status` exposes soil class/compaction/stone/lime/water/history | `observability.ts#getFieldStatus` (504) returns `soilClass`, `compaction`, `stoneLoad`, `limeStatus`, `soil.ph/texture`, `soilWaterMm`, `cropStand`, `gddAccrued`, `fieldWaterBudget` | source-verified | Pass |
| `get_field_status` is field-scopable | schema (`field_id`, `field_ids`), `fieldList`, `pagingError` | runtime-probed (pure boundary read) + source | Pass |
| `get_variety_ranking` callable with crop | handler reads `crop`/`cropId`/`crop_id` (`observe.ts:1713`) | source-verified | Handler pass; provider schema rejects bare `crop` (F-VS-01) |
| `get_variety_ranking` accepts `remainingGdd` / `frostRisk` | handler 1715–1745 | runtime-probed (pure boundary read) | **Fail** — rejected as additional properties (F-VS-01) |
| `get_variety_ranking` optional `fieldId` | handler 1719, schema `field_id`; `validateToolArgs` accepts `fieldId`/`field_id` | runtime-probed (pure boundary read) | Pass |
| `get_market_offers` returns destination prices/buyers | `observe.ts:1832` handler builds `forwardOffers` from `marketPrice` + catalog channels + `specialtyContractDocs` | source-verified | Pass (no variety dimension) |
| No market destination in ranking | handler has no destination argument; `rankVarieties` signature (255) | source-verified | Pass as documented (VS-01 open) |
| Soil class enter ranking at tool layer only | `soilClassYieldMultiplier(field?.soilClass)` multiplied post-sort (1760) | source-verified | Pass |

## Complete trace

### Public tool surface

| Tool | Order / domain / phase | Schema | Handler | Availability |
|---|---|---|---|---|
| `get_field_status` | 1.5 / observe / `*` | generated read schema: `field_id`, `field_ids`, `include_zones`, `cursor`, `limit` (closed) | `observability.ts#getFieldStatus` (504) | `isAgentAdmitted`; no `available`/`prerequisite`; phase `*` |
| `get_variety_ranking` | 70 / observe / `*` | generated read schema: `crop_id`, `field_id`, `variety_id`, `seed_lot_id`, cursor/limit — **missing `remainingGdd`, `frostRisk`, `crop`** | `observe.ts#observeToolEntries` entry (1702) | always; no `prerequisite` |
| `get_market_offers` | 71 / observe / `*` | generated read schema: `crop_id`, cursor/limit | `observe.ts` entry (1832) | always |
| `get_soil_report` | 20 / observe / `*` | generated read schema — **missing `field_id`** (F-VS-02) | `observe.ts` entry (976) | always |
| `get_soil_status` | 1.8 / observe / `*` | generated read schema: `field_id` | `observability.ts#getSoilStatus` (2445), delegates to `get_soil_report` | always |

All are `readOnly` handlers, phase `*`, admitted by `isAgentAdmitted` (`placeholder !== true &&
agentSafe !== false`), with no domain prerequisite. `availableToolsForState` therefore returns them
in every phase/state.

### Engine + observation

- `get_field_status` reads persisted `FarmState.fields`: `soilClass`, `compaction`, `stoneLoad`,
  `lime.status`, `soil.ph/texture/waterMm`, `cropStand` (stage, `varietyId`), `gddAccrued`,
  `fieldWaterBudgetView`, `weedRiskView`. It also computes `waterFilledPoreSpace` and
  `soilTrafficabilityReason` from `field.soil`.
- `get_variety_ranking` calls `rankVarietiesCanonical` (`engine/varieties.ts:336`), which merges
  `VARIETIES` (engine) and `rankCatalogVarieties` (catalog) by id, then multiplies each
  `expectedYieldFactor` by `soilClassYieldMultiplier(field?.soilClass)`; `remainingSeasonGddForDay`
  and `seededFrostRiskForDay` supply the defaults.
- `get_market_offers` is a pure projection over `state.market` and catalog channels; it adds
  `forwardOffers`, `buyers`, `deliverySlotsByBuyer`, and `specialtyContractDocs`. It does not
  mutate state and carries no variety-specific quote.

### Persisted state / invariants

- Reads are pure (`state` returned unchanged). `assertStateInvariants` is invoked by
  `runner/dispatcher.ts` after mutable calls and at snapshot storage; field/cropStand shapes it
  validates include `varietyId`.
- `get_variety_ranking` returns `UNKNOWN_CROP` when neither engine nor catalog knows the crop, and
  `UNKNOWN_ID` for an unknown `fieldId` (`observe.ts:1727`), so the failure is specific.

### Observation / alert

- Field-level orientation is primary via the read tools; `buildObservation` projects fields
  (`observe.ts#buildObservation`) including `cropStand.varietyId` and `fieldDecisionProjection`
  (`observe-alerts.ts:3856`, which includes `limeStaleStatus` and decision fields).
- No observation alert is raised for a missing variety choice or a stale ranking; the ranking is a
  read-only aid.

### Ledger / NAV

Read-only: no ledger entry, no cash movement, no NAV change.

## Stage verdict

**Functional in source** for reading the field/SOIL inputs, with the `get_variety_ranking`
blast-radius defects **F-VS-01** (explicit `remainingGdd`/`frostRisk` and bare `crop` rejected by the
exported schema) and **F-VS-02** (`get_soil_report` cannot be field-scoped; use the `get_soil_status`
alias). Runtime behaviour was not re-probed.
