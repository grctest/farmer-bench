# Stage 1 — Catalog identity

Question: does the `diesel` row load with its published price and tier bands from
catalog authority, and is a caller price rejected?

Evidence classes used below: **source-verified** (current file/symbol read),
**committed-artifact** (dated checked-in test/artifact, not re-run), **historical**
(prior audit in this folder), **runtime-probed** (none — not authorized).

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| E — Exposed | Pass | One `diesel` product row; one public `refuel` path; closed provider arg set. |
| R — Reachable | Pass | Catalog bundle assembled at run creation; `context.catalog` provided to tool handlers. |
| X — Executed | Pass | `dieselQuoteCentsPerL` derives the quote from the loaded row; opening lot `L-001` is stamped diesel. |
| F — Effective | Pass (with D-09) | Base price is catalog-derived; fee/tier legs are engine constants that happen to match the catalog's `quote_adjustments`. |
| O — Observable | Pass (with D-10) | `get_observation` publishes a quote and tiers; the observation quote currently uses the fallback, not the catalog row. |
| S — Settled | Pass | No money moves at quote time; later postings are ledger-derived. |
| P — Repeatable | Pass | Quote is a pure function of catalog + state; no caller price enters. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| `diesel` row loads: base 120c/L, `price_index: diesel`, supplier `fuel_terminal`, adjustments 15c/20c | `src/farmbench/catalog/data/products/fuel.json` (`products[0]`) | source-verified |
| Row shape is schema-validated; price index resolved at bundle assembly | `src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`; `src/farmbench/catalog/loader.ts#buildCatalogBundle` cross-reference check | source-verified |
| Run assembly resolves the `diesel` product and passes it to the scheduler | `src/farmbench/engine/systems.ts:92-97` | source-verified |
| Refuel handler reads that same catalog row for its quote | `src/farmbench/tools/registry/machinery-logistics.ts:845-853` | source-verified |
| Quote = catalog base + active fuel shock + macro coupling; 120c fallback only when absent | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1424-1455` | source-verified |
| `refuel` provider args contain no price key (`grade`, `litres`, `machineId`, `source` only) | `src/farmbench/tools/input-schema-fallbacks.json` (`"refuel":[…]`) | source-verified |
| Handler never reads a caller price; `grade` is a label echoed in `ignoredArgs` except at the pump | `src/farmbench/tools/registry/machinery-logistics.ts:823-836` | source-verified |
| Opening lot is diesel, summer, clean, 1,000 L @ 120,000c | `src/farmbench/engine/scenario.ts#OPENING_DIESEL_LOT:70-80` | source-verified |
| Test pins catalog-base usage over the 120c fallback | `lat.md/tests/unit.md:835`, `tests/unit/entity-readiness/*` | committed-artifact |
| Prior audit recorded catalog price authority as live | prior `README.md`/`findings-and-fixes.md` in this folder | historical |

## Complete trace

- **Public tool:** `refuel` — `refuelToolEntry` (`machinery-logistics.ts:796-804`, order 73, domain `machinery`, phase `M/A/E`), exported into `machineryToolEntries` (`tools/registry/machinery.ts:2038`) and sorted into `TOOL_REGISTRY` (`tools/registry.ts:844`). No state/domain gate applies (`availableToolsForState`, `registry.ts:1054-1088`).
- **Handler:** `machinery-logistics.ts:805-1163`; catalog lookup at `:846-848`; `dieselQuoteCentsPerL` call at `:845-853`.
- **Mutation:** none at identity stage; the persisted diesel row is the opening inventory lot `L-001` (`scenario.ts#OPENING_DIESEL_LOT`).
- **Night / system caller:** catalog load at run creation (`catalog/loader.ts#buildCatalogBundle`); no Night caller needed for identity.
- **Observation:** `src/farmbench/engine/observe.ts#buildObservation.fuel` (`:279-302`) publishes `quoteCentsPerL`, tiers and delivery fee; `get_observation` (`tools/registry/observe.ts:316`) is the public entry.
- **Ledger effect:** none at quote time; identity feeds later `fuel`/`fuel_expense` postings.
- **Exact authority symbols:** `catalog/data/products/fuel.json#diesel`, `catalog/products.ts#parseProductCatalog`, `engine/machinery.ts#dieselQuoteCentsPerL`, `tools/registry/machinery-logistics.ts:845`.

## Findings touching this stage

- **D-09 (Low):** `fuel.json#quote_adjustments` (15c and 20c) are parsed by `ProductCatalogSchema` but have no engine consumer; `FUEL_DELIVERY_FEE_CENTS_PER_L` and `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` are hard-coded. A catalog edit would not move the fee.
- **D-10 (Low):** `buildObservation.fuel.quoteCentsPerL` (`observe.ts:287-292`) omits `catalogProduct`, so the board reports the 120c fallback rather than the published row. Today the values coincide; parity breaks on a catalog change.

## Resolved since prior audit

Caller price injection and catalog-price authority are live; not re-reported as open.
