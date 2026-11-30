# Stage 1 — Identity, catalog and acquisition (swine, rerun3)

Verified current: `swine` is a distinct catalog species at 30000¢/head with a 0–100 head ceiling and 8-sow limit. Verdict: mostly functional (SW-02).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Catalog id/name/price | `catalog/data/animals/animals.json` → `id:'swine'`, `purchase_price_cents_per_head:30000`, `units:'0-100 (0-8 sows)'` | source-verified | pass |
| Animal id set | `catalog/schemas.ts#ANIMAL_IDS` includes `'swine'` | source-verified | pass |
| Catalog load | `catalog/animals.ts#parseAnimalCatalog` | source-verified | pass |
| Buy schema/cap | `tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS`, `canonicalSpeciesId` | source-verified | pass; SW-02 |
| Housing caps | `engine/livestock-constants.ts#HERD_HOUSING_CAPS.swine=100` | source-verified | pass |
| Guide/status | `get_livestock_guide`, herd status via `engine/observe.ts#buildObservation` | source-verified | pass |

## Full trace

- **Tool/action/schema:** `buy_livestock` with `speciesId`/`head`/`facilityId`; buy-side validates species, integer head, capacity and named facility (`registry-livestock-sales.ts:1414-1611`).
- **Registration/availability:** single livestock tool entry; phase M/A/E; requires livestock ownership.
- **Handler → mutation → Night:** handler posts equipment/cash via `postLedgerEntry`; herd persisted; `engine/livestock-tick.ts#advanceHerdForTick` consumes it.
- **Persisted state/invariants:** head and cap in `HERD_CAPACITY_CAPS`; `assertStateInvariants` checks stock.
- **Observation/ledger/NAV:** `buildObservation` publishes herd status; `postLedgerEntry` settles once; `engine/scoring.ts#scoreFarmRun` includes herd value.

## Findings / now-fixed

- SW-02 (Medium): `swine_finish`/`pig`/`hog` collapse to `swine`; one growth track, no distinct nursery/sow species.
- Now-fixed: 114-day gestation agreement; `swine` distinct in `ANIMAL_IDS`.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity, catalog and acquisition (swine, rerun3)** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `SPECIES_RATIONS`, `BREEDING_WINDOWS`, `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts#livestockSaleGate`, `cullClassForHerd`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
