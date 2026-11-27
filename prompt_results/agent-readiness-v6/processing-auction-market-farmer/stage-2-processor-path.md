# Stage 2 — Processor path

## Stage verdict

Partially functional. `send_to_processing` enforces gate, slots, catalog weights and species-specific pricing with a Night receivable, but `manage_livestock action=processor_delivery` uses caller-controlled capacity/weight values and the herd-scale capacity helper is unwired (source-verified; runtime not re-probed).

## Scope

Trace `send_to_processing` (`species`, integer `headCount`/`head`, optional `pickupDay`) and `manage_livestock action=processor_delivery`: requested-day capacity, finite usage, welfare/weight acceptance, species pricing, receivable booking and pickup settlement. Do not assume shared capacity or economics.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `send_to_processing` in `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (:895, order 66, phase `M/A/E`); `processor_delivery` in `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (:465). | source-verified |
| Provider schema / fallback / aliases | `send_to_processing` admits `species`, `head`/`headCount`, `pickupDay`, `transportCondition`; `manage_livestock` admits `dailyCapacityHead`, `minWeightKg`, `maxWeightKg`. | source-verified |
| Dispatcher validation | `validateToolArgs`; integer head and pickup day bounds; gate failure returns specific code without mutation. | source-verified |
| Handler | `send_to_processing` (:901-1130) picks the first matching herd, applies gate/slots/catalog bounds, books receivable; `manageLivestockDepth` (:465-599) uses caller bounds and books receivable directly. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `#processorDeliveryAcceptance`, `#processorTransportSettlement`, `#processorPickupFromSale`, `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts:248-256` settles scheduled `kind:'processing'` items Nightly. | source-verified |
| Persisted state / invariants | `processorDeliveryUsage` per day, scheduled receivables, movement records; `assertStateInvariants` checks scheduled items and ledger. | source-verified |
| Observation | `get_processor_queue`, `get_livestock_movements`, `get_observation` slot/gate readouts. | source-verified |
| Ledger / NAV / scoring | Processor receivable debits and Night cash credit via `src/farmbench/engine/market-system.ts#settleDueProcessing`; `scoreFarmRun` includes receivables. | source-verified |

## Positive path

A cleared feedlot herd is sent with `pickupDay=day+14`; slots accept the head, catalog weight bounds and transport welfare pass, a receivable is booked, and Night posts cash once.

## Negative / guard path

Gate block → specific `STANDSTILL_BLOCK`/`QUARANTINE_BLOCK`/`WITHDRAWAL_BLOCKED`/`CERTIFICATE_REQUIRED`; full slots → `NO_DELIVERY_SLOT` (stage 5 recovery in `market-rhythm`); below welfare floor → `DELIVERY_REJECTED`.

## Citations

`src/farmbench/tools/registry/markets.ts:895-1130`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:465-599`; `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `#processorDeliveryAcceptance`; `src/farmbench/engine/market-system.ts:248-256`.

## Stage findings

- **PA-01 — High:** `manageLivestockDepth processor_delivery` reads capacity and weight bounds from caller input (:524-542) while `send_to_processing` uses fixed capacity/catalog bounds (:984,:1069-1077); the two handlers neither share capacity nor economics.
- **PA-02 — Medium:** `src/farmbench/engine/livestock-processing.ts#processorDailyCapacity` (:56) and `#processorCapacityGate` (:91) have no live callers, so the documented herd-scale daily capacity never binds.
