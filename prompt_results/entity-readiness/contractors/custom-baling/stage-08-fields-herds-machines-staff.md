# Stage 8 - Interaction with fields, herds, machines and staff

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Fail on crew substitution; pass on isolation.** The booking consumes a real `fieldId` in phase `M/A/E`, and baling changes neither the field's crop nor its soil. Hired `bale_straw` crew-days do **not** substitute for an unavailable owned baler/operator (there is no double-count only because there is no count at all). Feed quality, livestock FCR and stored-feed inventory are affected only by the farmer's own curing/storage actions, and baling stays a distinct service id from `hauling`, `trucking`, `combine_harvest` and `till`.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_contractor service:baling` | order 72, `M/A/E`, external labour | `hireContractorToolEntry` | - | - | - | - | - | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | source-verified |
| Reachable | real field id | field exists (`UNKNOWN_FIELD`) | lines 285-288 | - | - | - | - | - | same | source-verified |
| Executed | immediate | - | lines 714-1316 | no field change | - | completed order appended | - | posting | same | source-verified |
| Executed | booked | - | lines 379-713 | no field change at hire | `settleDueContractorBookings` | `contractor_booking` | booking alert | posting at Night | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | source-verified |
| Effective | - | - | - | field crop/soil unchanged for baling | - | - | - | - | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (no contractor caller for baling) | source-verified |
| Effective (crew) | - | - | - | crew-days never bound to a work order | `capacityResourcesForState` has no contractor source | - | - | - | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Observable | - | - | - | - | - | - | recorded-only flag, next tool | - | `src/farmbench/engine/observe-views.ts` lines 5431-5505 | source-verified |
| Repeatable | - | - | - | - | - | booking capped at 32, per-week pool | - | - | `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS` | source-verified |

## Trace

### 1. Field binding without field mutation

- Both paths resolve a real field (`hire-contractor.ts` lines 285-288).
- For baling `next` stays the input state through the whole effect block (`861-1210`): there is no `bale_straw` branch. The booked settlement likewise returns early for `recorded_only` (`coop-system.ts` lines 994-1000).
- The field's `cropStand`, soil, residue and forage windrow are untouched by the hire. The generic `bale_straw` completion (which would consume residue and mint straw bedding) is not invoked (`crop-operations.ts` lines 2316-2345; see Stage 2).
- The immediate hire *does* append a completed `bale_straw` order bound to the field (`hire-contractor.ts` lines 1232-1260), which is a durable field reference with no effect - the trigger for BAL-01.

### 2. Crew-day substitution fails (BAL-02)

- `capacityResourcesForState` derives crew from `1 + employed hands`, machines from the delivered fleet and trucks from the serviceable grain trucks. It has no contractor reference (`src/farmbench/engine/scheduler/capacity.ts`, `#capacityResourcesForState`).
- The scheduler's activation gate requires a machine and operator for active/reserved orders (`registry-work-orders.ts#activateCropWorkOrderCore` lines 2656-2731; `invariants.ts` lines 954-961).
- `manage_forage` bale orders are ordinary work orders (`registry-work-order-forage.ts` lines 211-224) and `start_work_order` `bale_straw` orders need an owned baler and operator too (`registry/scheduler.ts` lines 368-382; `registry-work-orders.ts` lines 2656-2731).
- A `contractor_booking` is a scheduled item, not a machine, operator or capacity resource. Nothing reads its `quantity` to bind work: the only readers are the hire's own quote context, observation, the payable wall and NAV (`hire-contractor.ts` lines 107-153; `observe-views.ts` lines 5431-5505; `obligations-night.ts` lines 52-57; `scoring.ts` lines 1567-1575).
- The immediate hire appends an already-complete order with `machineId: null, operatorId: null`; it does not dispatch anything (`machinery-system.ts` lines 1227-1254 skips it).
- Therefore the paid crew-days cannot cover an unavailable baler or operator, and "without double-counting labour" is vacuous: the crew is never counted.

### 3. Feed, FCR and stored feed

Forage lots (hay/silage) are minted only through the owned `forage_field` completion (`forage.ts#baleForage` via `crop-operations.ts` lines 1641-1655); they then enter inventory and feed reserves. The baling hire writes no forage lot and no inventory (`hire-contractor.ts` handles only the ledger and a null-machine order). Livestock FCR reads reserve feed quality (`livestock-tick.ts#finalizeHerdTick`, `calibrated-livestock.ts#calibratedFeedConversionRatio`), which the hire cannot change. The farmer's own `manage_forage` curing/baling and storage actions remain the only writers, as Stage 6 documents.

### 4. Service distinction

`baling` is its own id in `CONTRACTOR_SERVICE_IDS` with its own pool entry, peak week, label and enabling tool (`contractor-capacity.ts` lines 14-70 and 79-120). It shares the recorded-only *classification* with hauling/trucking (`hire-contractor.ts` lines 68-72) but not their operation: baling maps to `bale_straw` while hauling/trucking map to `haul` (`789-800`). Combine harvest, till and spraying take different effect branches (`866-1210`). No alias collapses baling into another service.

## Findings

- BAL-02 (High) - hired baling crew-days never substitute for a baler/operator or reach any production path.
- BAL-01 (Critical) - the appended field-bound order (and any booked item) survives a land sale and crashes the Night invariant (Stage 9/12).

## Not re-probed

No work order was dispatched. The absence of a contractor capacity source is verified by reading the scheduler capacity derivation and every reader of `contractor_booking.quantity`.
