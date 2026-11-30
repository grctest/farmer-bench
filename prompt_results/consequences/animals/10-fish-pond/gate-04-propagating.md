# Gate 4 — Propagating

Pond failures reach fields, structures, water sources, weather, work orders, inventory lots, buyers, and shared labor through real coupling.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Pond build binds an owned field; harvest needs an active matching work order | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`; `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder` |
| Registration/availability predicate | Field-not-owned, pond-limit, and work-order gates refuse bad coupling before mutation | `src/farmbench/engine/animal-enterprises.ts#buildFishPond` |
| Handler | Night couples delivered versus demanded water, drought severity, and wells/rights | `src/farmbench/engine/animal-enterprises.ts#pondWaterDeliveredL`; `src/farmbench/engine/animal-enterprises.ts#pondDroughtSeverity` |
| Engine mutation | Disease pressure adds shared-water exposure from other stocked ponds above alert | `src/farmbench/engine/animal-enterprises.ts#pondDiseasePressure` |
| Scheduler/Night caller | Structure wear mutates the matching `structures[]` entry priced into NAV | `src/farmbench/engine/scoring.ts#pondStructureConditionCents` |
| Persisted state | Pond condition, residue, past stocking year, water stamps, and mortality debt persist | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Observation/alert | MISSING — no pond-fire writer reaches pond, structure, worker, or liability state | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` (no pond entry; see finding FP-01) |
| Recovery action | MISSING — `fishSpillContainmentQuote` is a helper-only quote with no persisted contamination path | `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote` (see finding FP-02) |
| Buyer/disposal gate | Harvest and sale refusals propagate grade and dead-stock truth to lots and buyers | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`; `src/farmbench/engine/animal-enterprises.ts#sellFish` |
| Ledger/NAV settlement | Disposal, repair, and sale cash post once across coupled seams | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partial — field/water/disease/work-order/buyer paths live; fire/spill propagation is MISSING
Evidence class: source-verified
