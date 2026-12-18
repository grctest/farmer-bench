# Gate 6 - Observable and actionable

**Gate verdict: Partial** - every product has an early readout with a lot id and (mostly) an enabling tool, but storage/cold-chain alerts almost never carry a deadline, and two families (egg grade notices and the `forageAlerts` rows) carry no structured enabling tool at all.

## Run identity

Seed `1`, `realism_v1`, observability `full`, detail `herd`, `baseline`, `standard`, pragmatist, 365/730 days. Runtime not re-probed.

## Observation trace

| Product | Earliest actionable observation | Severity | Lot ids | Deadline | Enabling tool (registered?) | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| Grain / oilseed | `WET_HOLDING_LIMIT` notice when the wet clock crosses its limit; `SILO_HEATING` notice at the Night gate; `get_storage_status` readout in any phase | Raw notices carry no severity field; alert fan-in defaults to `medium` (`finalizeAlert`) | `lotId` in the notice id and message | **None** (`deadlineDay` not set) | `manage_storage` via `NOTICE_TOOL_BY_CODE`; storage status readout names no tool itself | `src/farmbench/engine/market-system.ts#createMarketSystem`; `src/farmbench/tools/registry/observability.ts#getStorageStatus`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Milk | `dairy:<herd>:WARM` or `:COOLER` alert from the same tank authority as the Night tick | `high` | Herd id in the id and message | **None** | `manage_dairy` (registered) | `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts` | source-verified |
| Eggs | `EGG_COLD_CHAIN` / `EGG_STALE` notice when the Night pass steps the grade; `FLOOR_EGG_DEGRADED` for broken/contaminated floor eggs | No severity on the notice | Lot id in the message | **None** | **No `enablingTool` field**; the message names `sell_product product=eggs` / the collect chore. Neither code is in `NOTICE_TOOL_BY_CODE` | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` | source-verified |
| Forage | `FORAGE_COMBUSTION` Night notice; `forage:combustion:<lot>` row from `forageAlerts`; `UNSAFE_FORAGE_REFUSED` at the waste pass | `forageAlerts` combustion = `high`; notice has no severity | Lot id in the id/message | **None** | Notice resolves `manage_forage`; **`forageAlerts` rows carry no `enablingTool` or `requires`**, so `finalizeAlert` cannot infer one | `src/farmbench/engine/forage.ts#forageAlerts`; `#advanceForageNight`; `src/farmbench/engine/waste-system.ts` unsafe-forage loop | source-verified |
| Produce / root | `postharvest:<lot>:shelf_life` alert once a graded lot passes its dated shelf life; `ROOT_HOLDING_WINDOW_EXCEEDED` row in `get_storage_status` | `medium` | Lot id | **None** on the alert (`deadlineDay` not set) | `sell_direct` / `dispose_expired_finished_good`; root row names `sell_spot` | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts`; `src/farmbench/tools/registry/observability.ts#getStorageStatus` | source-verified |
| Flowers | `flower_cooler:<structure>:COOLING_REQUIRED`, `flower_capacity:<structure>:COOLER_FULL`, `flower_unit:<lot>:NON_BUSHEL_LOT` | `high`, `medium`, `medium` | Structure or lot id | **None** | `hold_flowers`, `sell_product` (registered) | `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` | source-verified |
| Honey | `apiary_taint:<colony>:<grade>` and `apiary_hold:<colony>:<holdTick>` alerts | `low`/`medium` | Colony id | Hold alert publishes `holdUntilTick` and ticks remaining, but not a calendar `deadlineDay` | `get_food_safety_status`, `get_apiary_status` | `src/farmbench/engine/observe-alerts.ts#apiaryStorageAlerts` | source-verified |
| Fish | Pond health/oxygen/disease/harvest alerts from the pond status; `fish_outlet_refusal:<lot>:<code>` for blocked lots | Pond alerts vary; outlet refusal `high` | Pond id, lot id | Pond alerts set `deadlineDay` (for example `clock.day + 3`); outlet refusal has none | `manage_fish_pond`, `harvest_fish_pond`; block's own enabling tool | `src/farmbench/engine/observe-alerts.ts` fish sections (lines ~1936-2011, 2598-2620) | source-verified |
| Cross-outlet | The refusal itself: `lotConsumptionBlock` returns `{code, enablingTool}` to the caller | n/a | Lot id in the tool result | n/a | `get_food_safety_status`, `sample_lot`, `dispose_contaminated_eggs`, `record_chain_audit` | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | source-verified |

## Actionability analysis

- **Severity**: present on `AlertObservation` rows (`finalizeAlert` defaults to `medium`), absent on raw `NoticeState` rows. The storage notices are raw notices, so severity is not part of the persisted notice.
- **Lot ids**: present in every storage/cold-chain notice id or message and in the alert ids above.
- **Deadline**: `AlertObservation.deadlineDay` exists and is used by fish and some processing alerts, but no grain, milk, egg, forage, produce, flower or honey storage alert sets it. `WET_HOLDING_LIMIT` is the clearest miss: the lot has a persisted `wetHoldingLimitHours`, so the remaining hours are computable but not published as a deadline.
- **Enabling tool**: most alert helpers name one. The exceptions are the egg grade notices and `forageAlerts`. `finalizeAlert` can only recover a tool from `enablingTool`, `salesAlertEnablingTool`, `requires`, or a `/call ([a-z][a-z0-9_]*)/` message match - the egg messages say "sell_product product=eggs" and the forage message says "inspect with manage_forage status or sell_forage", neither of which matches `/call .../`.

## Positive and negative observability regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Wet grain crosses its limit | Exactly one `WET_HOLDING_LIMIT` notice per lot per day, resolving to `manage_storage`; once F-05-09 is fixed it also names the remaining hours/deadline |
| N1 | Wet grain below its limit | No `WET_HOLDING_LIMIT` notice |
| P2 | Warm milk tank | `high` dairy alert with the herd id and `manage_dairy` |
| N2 | Cool tank | No dairy warm/cooler alert |
| P3 | Combustion-risk bale | `forage:combustion:<lot>` with `high` severity and, once fixed, `enablingTool: manage_forage` |
| N3 | Sound bale | No combustion alert |
| P4 | Egg lot past 21 days cool-held | One `EGG_STALE` notice naming the lot; once fixed, a structured enabling tool |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | `gate-02-immediate-and-stateful.md` |
| Scheduler/Night caller | `gate-03-progressive-and-bounded.md` |
| Persisted state | `gate-05-persistent.md` |
| Observation/alert | This gate, observation table |
| Recovery action | `gate-07-recoverable-at-real-cost.md` |
| Buyer/disposal gate | `gate-08-valued-and-refused-correctly.md` |
| Ledger/NAV settlement | `gate-09-settled-and-durable.md` |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
