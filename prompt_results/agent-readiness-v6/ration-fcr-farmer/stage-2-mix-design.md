# Stage 2 — Mix design (ration / FCR)

**Stage verdict:** Partially functional.

**Scope:** `order_input` feed lots, `mix_tmr` (M/A/E, livestock/inputs gated), `manage_livestock action=feed` with `components`, `rationId`, `quantityKg`, `phase`, `transitionDays`, `bunkCmPerHead`; evaluation of ration completeness against needs.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`mix_tmr` at 428–433) | source-verified | `mix_tmr` phase M/A/E, inputs domain. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#V3_HANDLER_ARG_KEYS`, `src/farmbench/tools/registry.ts#fallbackInputSchema` | source-verified | `components`, `rationId`, grain/protein/mineral lot keys advertised. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to the real handler. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (289–563), `src/farmbench/tools/registry/inputs.ts` (434–563) | source-verified | Single-lot debit at 458–463; `mix_tmr` validates lots and value at 463–538. |
| Engine mutation | `src/farmbench/engine/livestock-ration.ts#evaluateRation` (179), `#assessFeedHazard` (261) | source-verified | Completeness and hazard stamped on `feedLot`. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (148, 200–247) | source-verified | Completeness outputMultiplier multiplies nightly gain. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Inventory quantity/value and ration seam bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1377) | source-verified | Nutrition slice lacks ration completeness flag. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#collectRawSums` (448–456) | source-verified | Credited lot value enters NAV once. |

## Positive path

`mix_tmr` composes a real `tmr-ration` lot from ≥2 validated feed lots, enforces 40–85% grain share and moves value with quantity (inputs.ts:463–551). Feeding a bought lot validates integer kg ≤ lot quantity and debits quantity and value (registry-livestock.ts:329–338,458–463).

## Negative / guard path

`feedLivestock` builds `components` from the caller's declared list plus the one lot's product (registry-livestock.ts:342–347), scores it via `evaluateRation` (375) and returns `rationComplete`/`rationCompleteness` (531–532), but debits only `inventory[lotIndex]` (458–463). A caller can declare a complete four-line swine ration while consuming a single grain lot; the completeness signal is declarative, not backed by physical multi-lot consumption. No `consumedComponents` is returned.

## Findings

- RF-01 (High): declared components are scored but only one lot is debited — [findings-and-fixes.md](findings-and-fixes.md).
