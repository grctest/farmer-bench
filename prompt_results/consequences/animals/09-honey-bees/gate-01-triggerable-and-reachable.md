# Gate 1 — Triggerable and reachable

Every bee starvation, mite, dearth, queen, drift, contract, and winter case is reachable through public tools and Night systems.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_bees action=establish/feed/treat/requeen/split/move/harvest/contract/dispose_colony/sell_hive` plus spray work orders | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Registration/availability predicate | `buy_livestock` rejects `bees` with `USE_APIARY_TOOL`; apiary tools advertised once colonies exist | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Handler | Establish, feed, treat, requeen, split, move, harvest, contract, dispose, and resale handlers validate state and funds | `src/farmbench/engine/bees.ts#updateColony`; `src/farmbench/engine/bees.ts#disposeColony`; `src/farmbench/engine/bees.ts#sellHiveColony` |
| Engine mutation | Health, population, mite, syrup, queen, taint, contract, lot, and value mutations | `src/farmbench/engine/bees.ts#updateColony`; `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Scheduler/Night caller | Apiary Night tick advances mites, dearth, queen loss, water, winter, and storage | `src/farmbench/engine/bees.ts#updateColony` (Night path); `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor` |
| Persisted state | `ColonyState` (`B-<n>` ids), high-water mark, queen, withdrawal, siting, contracts, lots | `src/farmbench/engine/bees.ts#ColonyState`; `src/farmbench/engine/apiary-gates.ts#allocateColonyId` |
| Observation/alert | `get_apiary_quality`, `apiaryAlerts`, and contract readouts name enabling tools | `src/farmbench/tools/registry/foundation.ts#apiaryQuality`; `src/farmbench/engine/bees.ts#apiaryAlerts` |
| Recovery action | Paid feed, treatment, requeen, split, reposition, clean storage, withdrawal wait, winter ration | `src/farmbench/engine/apiary-gates.ts#splitGate`; `src/farmbench/engine/bees.ts#SMOKE_TAINT_MITIGATION_PCT` |
| Buyer/disposal gate | Grade, taint, residue, withdrawal, and standing gates at honey and hive outlets | `src/farmbench/engine/apiary-quality.ts#honeyGrade`; `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` |
| Ledger/NAV settlement | Feed, treatment, pollination, honey, resale, and disposal cash post once into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
