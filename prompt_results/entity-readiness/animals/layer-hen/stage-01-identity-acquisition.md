# Stage 1 - Identity, catalog and acquisition

Entity `layer` ("Laying hen"). No runtime probe.

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/catalog/data/animals/animals.json` row `layer`: 350c/head, `starter_head` 60, products eggs/spent-hens/manure; `src/farmbench/catalog/animals.ts#parseAnimalCatalog` rejects duplicate ids | source-verified | pass |
| Reachable | `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS.layer = 1500`; `HERD_MIN_CAPACITY_CAPS` has no layer entry (min 1); `buyLivestock` checks the species cap before any ledger write | source-verified | pass |
| Executed | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` rejects non-positive/unsafe head and over-cap purchases before mutation | source-verified | pass |
| Effective | Purchase creates a herd with a stable id and debits cash | not re-probed | unproven |
| Observable | `get_livestock_guide` / herd status publish the starter and cap (provider-visible entries in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`) | source-verified (registration) | pass |
| Settled | Acquisition is a one-time purchase posting; no receivable is created | source-verified (cap/ledger guard order) | pass |
| Repeatable | A second purchase is bounded by the same 1,500-head cap | source-verified (arithmetic) | pass |

**Trace.** `TOOL_REGISTRY` -> `buy_livestock` -> `buyLivestock` -> cap check (`currentHead + head > cap`) -> housing check -> ledger/cash -> herd row. `createLivestockSystem` is only the tick system, not the acquisition path (matches the prompt's note). The cap is duplicated on the tick side in `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `divergentHerdCapacitySpecies` is the drift assertion surface.

**Verdict.** Pass at source for identity and bounded acquisition.
