# Stage 6 — Observation and alerts (`fertilizer-n`)

Persona: seed `1` (declared), `realism_v1`, canonical `standard` opening,
365-day horizon. Runtime not re-probed. All claims **source-verified**.

**Stage result: fully functional** (with one Low recoverability gap noted in
[stage 7](stage-7-failure-modes-and-recovery.md), F-N-6).

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| E Exposed | pass | `get_input_market` (markets.ts:2023), `get_inventory` (observe.ts:421), `get_fertilizer_applications` (observe.ts:650), `get_nutrient_status` (observability.ts:2565), `get_nitrogen_balance` (:2655), `get_corn_mrtn_n_rate_band` (observe.ts:685) | source-verified |
| R Reachable | pass | All observe tools are phase `'*'`, `readOnly`, no prerequisite | source-verified |
| X Executed | pass | Handlers read persisted inventory/scheduled/soil/stand state; no independent observation state is written | source-verified |
| F Effective | pass | N pool, sufficiency band, recommendation reference, ETA, stock, shocks and in-transit cents are disclosed from the same authorities settlement uses | source-verified |
| O Observable | pass | State-derived quote decomposition (`macroCouplingReadout`), `ignoredMarketReadArgs` echo, `enablingTool:'fertilise_field'`, `nitrogenGuidanceHint`, notices | source-verified |
| S Settled | pass | Read-only tools mutate nothing; `buildObservation` projects stored state | source-verified |
| P Repeatable | pass | Repeated reads are stable; `inputOrdersInTransitCents` recomputed from `state.scheduled` | source-verified |

## Complete trace

- **Public tool/action + schema:** read tools listed in the matrix; `get_input_market`
  description "Return state-derived input quotes with live stock, delivery ETAs,
  supplier standing, seeded supplier price/strike outcomes, published
  macro-index terms, bulk tiers, active shock rationing, and the market
  rhythm/event status readout."
- **Registration / availability:** `get_inventory` order in the observe group,
  `get_fertilizer_applications` order ~50s; both `'*'`; `get_nutrient_status`
  1.93, `get_nitrogen_balance` 1.94 in observability.
- **Handler:** `get_input_market` maps catalog products through
  `inputMarketQuote` (markets.ts:2048+) and appends `inputMarketExtras`
  (`market-input-read.ts#inputMarketExtras`); `get_nutrient_status` builds
  `nutrientUptakeProfile` + `nitrogenSufficiencyBand`;
  `get_fertilizer_applications` returns completed applications enriched with
  application tick evidence (`registry/field-work-advisory.ts:322-330`).
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** `buildObservation` (`engine/observe.ts#buildObservation`)
  and `v6ObservationViews` project the same seams into the public observation.
- **Persisted state / invariants:** reads only persisted `inventory`,
  `scheduled`, `fields[].soil`, `fields[].cropStand`, `workOrders`.
- **Observation / alert:** enabling-tool integrity
  (`engine/enabling-tool-integrity.ts#validateRegisteredToolReference`) resolves
  `fertilise_field`; notices `INPUT_DELIVERY_LATE`, `INPUT_ETA_REVISED`,
  work-order `warnings`; `buildObservation` v6 views.
- **Ledger / NAV settlement:** no posting from reads.
- **Exact source symbols:** `engine/input-market.ts#inputMarketObservation`,
  `#inputOrdersInTransitCents`, `#macroCouplingReadout`;
  `tools/registry/market-input-read.ts#ignoredMarketReadArgs`,
  `#inputMarketExtras`; `tools/registry/observability.ts#getNutrientStatus`,
  `#getNitrogenBalance`; `engine/observe.ts#buildObservation`.

## Notes

- Expiry is not hidden: the order path checks persisted lot markers
  (`fertilizerLotExpiryDay`) and the lot id/expired flag is visible in inventory.
  Empty inventory is disclosed by `get_inventory` and the `INSUFFICIENT_INVENTORY`
  data (though without an `enablingTool` hint — F-N-6).
- Caller read filters that the board does not apply are echoed in `ignoredArgs`
  (`INPUT_MARKET_READ_FILTER_ARGS`), so a narrowed-looking read cannot deceive
  the agent.
