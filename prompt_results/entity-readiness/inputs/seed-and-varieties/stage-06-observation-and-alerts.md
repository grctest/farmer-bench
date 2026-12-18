# Stage 6 — Observation and alerts (`seed-*` / variety ids)

Persona: seed `1`, `realism_v1`, canonical opening `standard`, 365-day horizon.
Evidence class: **source-verified**; runtime not re-probed.

**Stage result: Fully functional.** Status/read tools disclose inventory, rate,
window, population band, variety ranking, in-transit prepaid cash and the next
enabling tool (`order_input`). One Low document drift: `plant_field`'s description
names a phantom `buy_input` tool alongside the live `order_input` (S-6).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `observe`/`observe` read tools phase `'*'`, single registrations, readOnly where appropriate. |
| Reachable | Pass | No prerequisites; available from the opening state. |
| Executed | Pass | Reads project persisted catalog/state through existing engine helpers, no mutation. |
| Effective | Pass | Bands, rankings, ETA and shortage alerts reflect persisted truth. |
| Observable/recoverable | Pass | Seed shortage alerts name `order_input`; pending inputs name due day; crop guide publishes variety ids/GDD. |
| Settled/durable | Pass | Read-only; no posting. |
| Repeatable/economical | Pass (support) | Bounded payloads via paging/guide caps. |

## Complete trace

| Lane | Source-verified detail | Evidence class |
|---|---|---|
| Public tool/action + schema | `get_seed_population_guide` (observe, `'*'`, readOnly), `get_variety_ranking` (observe, `'*'`), `get_crop_guide` (observe, `'*'`), `get_input_market` (markets), `get_inventory`, `get_fields`, `get_field_status`, `get_observation`, `get_replant_advice`, `get_planting_thermal_advice`. | source-verified |
| Registration + availability | `w3-read-tools.ts#seedPopulationGuideTool`, `observe.ts#observeToolEntries`, `observability.ts#observabilityToolEntries`, `markets.ts#marketsToolEntries`, `foundation.ts#foundationToolEntries`; `registry.ts#availableToolsForState` returns phase `'*'` reads in all five phases. | source-verified |
| Handler | `w3-read-tools.ts` 359–379 calls `seedPopulationForCrop` for one/all crops; `observe.ts` 1632–1659 calls `rankVarietiesCanonical` with catalog, seed, day, field soil multiplier; `market-input-read.ts#inputMarketExtras` merges `inputMarketObservation`. | source-verified |
| Engine mutation | None — all listed tools are read-only or projection helpers. | source-verified |
| Scheduler/Night caller | `engine/observe.ts#buildObservation` rebuilds per round from persisted state; `pendingInputs` at 341/2800/4062; no scheduler writes. | source-verified |
| Persisted state + invariants | Reads consume `state.inventory`, `state.scheduled`, `state.workOrders`, `state.fields[].cropStand`, catalog bundles; `assertStateInvariants` guards their shape. | source-verified |
| Observation/alert | `input-market.ts#inputMarketObservation` raises one `SEED_INVENTORY_SHORTAGE` alert per active plant order lacking seed, with required/available quantity and `enablingTool: 'order_input'`; `get_input_market` also exposes `refugeTerms`. | source-verified |
| Ledger/NAV settlement | No posting; informational values carry `basis`/advisory labels per `observe.ts#ObservationBasis`. | source-verified |

## Evidence matrix

| Claim | Exact source symbol / file | Evidence class | Verdict |
|---|---|---|---|
| Population bands/rate and acceptance disclosed | `w3-read-tools.ts#getSeedPopulationGuide`, `catalog/seed-populations.ts#seedPopulationForCrop` | source-verified | Pass |
| Variety choices, maturity/GDD and ranking disclosed | `observe.ts#get_variety_ranking`, `engine/varieties.ts#rankVarietiesCanonical`, `observability.ts#getCropGuide` | source-verified | Pass |
| In-transit prepaid cash and seed shortage disclosed with enabling tool | `input-market.ts#inputMarketObservation`, `market-input-read.ts#inputMarketExtras`, `observe.ts#buildObservation#pendingInputs` | source-verified | Pass |
| Next-morning ETA published | `inputs.ts` `order_input` description and result `dueDay`/`etaTick`; `input-market.ts#inputDeliveryEtaTick` | source-verified | Pass |
| `plant_field` description names an unregistered `buy_input` tool | `field-work.ts` line 296; no `buy_input` registration under `src/farmbench/tools`, no alias in `engine/enabling-tool-aliases.ts` | source-verified | **S-6 (Low)** |

## Findings touching this stage

S-6 (Low). Exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
