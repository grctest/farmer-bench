# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Partial**, with finding **FORAGE-01** (storage is checked at baling, not at mowing).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `manage_forage` (`mow_forage`, `rake_forage`, `bale_forage`) via `registry-work-order-forage.ts`; `start_work_order`; `refuel`. |
| Buffers | The windrow record plus stored forage lots. `baleForage` checks `storageCapacityAvailable(occupiedKg, FORAGE_STORAGE_CAPACITY_KG[storage])` and refuses with `nextStorage`/`enablingTool` when full (`src/farmbench/engine/forage.ts:992-1020`). |
| Mow buffer check | `beginForageCut` (`forage.ts:476-568`) checks stand, acres, crop, year and record caps but never storage capacity. |
| Rake | `applyForageWorkOrderCompletion` rake branch (`forage.ts:1253-1265`) only raises windrow quality by 2; no storage check. |
| Wet baling | `WET_BALING_SEVERE_MOISTURE_PCT` refusal (`forage.ts:918-921`), combustion risk bounded (`FORAGE_COMBUSTION_MAX_LOSS_SHARE` 0.2). |
| Fuel | 120¢/L + 15¢ delivery, 5%/2% bulk tiers, 5 L reserve at activation and during work; dry tank pauses (`machinery-system.ts:598-608`). |
| Rate scaling | `machineWorkRateFactor` × attachment condition × `(1 − slip)` at dispatch. |
| Capacity | 5.5 ac/h catalog literal (`registry-work-orders.ts:950-995`). |
| Partial field | Acreage-exact progress (`work-orders.ts:1142-1186`). |
| Persisted state | Forage `fields` (windrows), `lots`, `tests`, `budget`; machine fuel. |
| Observation | `forageAlerts`, windrow status in the forage status tool, low-fuel notices. |
| Ledger / NAV | Diesel posts fuel/inventory; bales mint inventory lots at settlement. |
| Evidence class | source-verified. |

## Assessment

The cutter has no grain tank; the windrow is the field buffer and stored forage is the capacity buffer. Baling is correctly capacity-gated, with a specific code and a next storage. But the mow (and rake) order is not: a full store still lets the agent cut a stand, consuming the year's cut, and only the later bale refuses. The windrow is bounded by the 24-field record cap, not by storage. Diesel pricing, reserve and the dry-tank pause are as published, and a partial field stops at the stored boundary.

## Gaps

- **FORAGE-01** (Medium): surface storage headroom (or a blocking warning) in `forageCutBlockReason` / the mow handler so a full store cannot strand a cut windrow.
