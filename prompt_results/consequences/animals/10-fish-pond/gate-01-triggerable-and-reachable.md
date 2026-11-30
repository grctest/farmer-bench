# Gate 1 — Triggerable and reachable

Every pond feeding, water, overstocking, timing, oxygen, disease, and mortality case is reachable through public tools and Night systems.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond` (care/ration), `aerate_fish_pond`, `treat_fish_pond`, `repair_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status` | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Pond tools advertised in field_work/livestock/markets domains; worker and funds validated per call | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Handler | Build/stock/care/aerate/treat/repair/harvest/sell handlers validate field, cap, season, stocking, worker, and funds | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`; `src/farmbench/engine/animal-enterprises.ts#stockFishPond` |
| Engine mutation | Health, survival, growth, ration, water, oxygen, disease, condition, and residue mutations | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Scheduler/Night caller | Unconditional aquaculture Night system settles every stocked pond | `src/farmbench/engine/systems.ts#createAquacultureSystem` |
| Persisted state | `FishPondState` (`POND-<yearIndex>-<n>` ids), `AquacultureState`, structures, lots | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Observation/alert | `fishPondStatus` plus `POND_*` notices fan out to the agent readout | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` |
| Recovery action | Ration correction, water wait, aeration, treatment, repair, rebuild, and replacement | `src/farmbench/engine/animal-enterprises.ts#aerateFishPond`; `src/farmbench/engine/animal-enterprises.ts#treatFishPond`; `src/farmbench/engine/animal-enterprises.ts#repairFishPond` |
| Buyer/disposal gate | `sellFish` with grade and dead-stock refusals; `fishLienSaleGuard` on pledged lots | `src/farmbench/engine/animal-enterprises.ts#sellFish`; `src/farmbench/engine/lender.ts#fishLienSaleGuard` |
| Ledger/NAV settlement | Capital, feed, care, disposal, and sale cash post once into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
