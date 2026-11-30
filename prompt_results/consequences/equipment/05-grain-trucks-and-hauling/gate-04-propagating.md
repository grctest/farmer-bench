# Gate 04 — propagating

Propagating — consequences reach affected neighbors, cohorts, fields, shared facilities, workers, equipment, buyers and liabilities through the real coupling path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Haul coupling across combine/bin, second truck, elevator/buyer, roads/entrances | haul + unload_grain chain |
| Registration/availability predicate | Truck-slot capacity: either truck down removes a real shared slot | capacity slot model (`capacityResourcesForState`) |
| Handler | One truck failure pauses orders and rebinds to second truck/contractor | pause + rebind handler |
| Engine mutation | Source-lot consumption, received-lot creation, storage fill, road/entrance wear | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `#storedQuantityInStructure` |
| Scheduler/Night caller | Scheduler slot loss starves combine/bin/elevator capacity explicitly | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | Source + received lot ids, elevator tickets, road/entrance state, shared slots | multi-entity state |
| Observation/alert | Slot-loss, entrance-failure and elevator-receipt observations | propagation alerts |
| Recovery action | Alternate truck/custom haul, rebook, dry/dispose | `src/farmbench/engine/finance.ts#recordCustomWorkSale` |
| Buyer/disposal gate | Contamination follows `L-<order.id>-ELEV` provenance into every buyer settlement | provenance gate |
| Ledger/NAV settlement | Each spread posting once (haul fee, custom-haul revenue, dockage) | once-only spread postings |

Verdict: Partially functional

Evidence class: source-verified
