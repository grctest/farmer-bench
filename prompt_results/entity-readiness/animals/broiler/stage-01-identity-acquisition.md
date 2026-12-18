# Stage 1 - Identity, catalog and acquisition

**Verdict: fully functional** (no stage findings).

Recorded identity: seed `farmbench`, ruleset `realism_v1`, individual livestock detail, canonical opening (60-layer herd `H-001`, 10,000,000 cash cents, 40 leased acres), 365-day horizon. No run was executed; all rows are source-verified or committed-artifact.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `buy_livestock` is one entry in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81.1, domain `livestock`, phase `M/A/E`) with a hand-written TypeBox schema whose `species` union is `ANIMAL_IDS minus bees`, which contains `broiler`. |
| Reachable | pass | No `available` predicate and no `prerequisite` on `buy_livestock`, so it is visible even before any herd exists; `parseAnimalCatalog` loads the `broiler` row from `src/farmbench/catalog/data/animals/animals.json`. |
| Executed | pass | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` resolves `canonicalSpeciesId('broiler')`, enforces the 300 minimum and 2,500 cap, posts a balanced ledger entry and allocates a high-water herd id. |
| Effective | pass | Head is added to state, `daysSinceBirth: 0` is stamped, starter feed/water reserves are charged at nominal feed value, and herd value equals the purchase cost. |
| Observable | pass | Success returns `herdId`, `pricePerHead`, `costCents`, `starterFeedKg`, `totalCostCents`; refusals carry `BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` with an enabling tool. |
| Settled | pass | Purchase debits `livestock` (and `inventory` for starter feed) and credits `cash` through `src/farmbench/engine/ledger.ts#postLedgerEntry`; cash is re-derived from the journal. |
| Repeatable | pass | A second purchase joins the existing herd (`existingIndex >= 0`) or allocates the next herd id from `herdIdHighWater`. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` -> `buy_livestock` | source-verified | Phase `M/A/E`; schema requires `species` and `head`; `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred` optional. |
| Registration/availability | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified | No `available`/`prerequisite`; phase gate only. |
| Catalog identity | `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `AnimalCatalogSchema` | source-verified | `broiler` id, display name `Broiler`, units `300-2,500/batch`, products `meat-chicken`/`manure`, `purchase_price_cents_per_head: 400`, feed/water/manure rates 0.11 kg / 0.22 L / 0.03 kg. The parser rejects duplicate ids and verifies each manure facility's `species_id` names a loaded animal (`facility_broiler_confinement_barn` names `broiler`). |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified | `HERD_MIN_CAPACITY_CAPS.broiler = 300` rejects a smaller order with `BATCH_BELOW_MINIMUM` before mutation; `HERD_CAPACITY_CAPS.broiler = 2,500` rejects an over-cap order with `HOUSING_CAP_EXCEEDED`; cash is checked after the starter reserve is added. |
| Engine mutation | same handler, new-herd branch | source-verified | Creates `HerdState` with `head`, `valueCents = costCents`, starter feed value, starter water, `healthPct: 100`, `housing`, `daysSinceBirth: 0`, `premisesId`, and a `purchase` movement. |
| Scheduler/Night caller | `src/farmbench/engine/livestock.ts#createLivestockSystem` | source-verified | The herd is picked up by the livestock tick on the next phase; the purchase itself is synchronous. |
| Persisted state/invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified | Non-negative reserves/outputs, bounded health, movement rows, herd-id uniqueness. |
| Observation | `get_herd_status`, `src/farmbench/engine/observe.ts#HerdDetailView` | source-verified | Herd appears with head, health, capacity, ration and poultry fields. |
| Ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#collectRawSums` | source-verified | Herd `valueCents` is a NAV asset; cash falls by the same cost. |

## Findings

None in this stage.

## Notes

- `broiler` is a distinct catalog row from `layer`; the internal alias `chicken -> broiler` exists in `src/farmbench/engine/calibrated-livestock.ts#normalizeLivestockSpeciesId` but is not reachable through the `buy_livestock` schema, so it does not collapse the identity.
- Cache-mint check: `buyLivestock` is the only writer of purchased birds and always debits cash; `placeChicks` adds only already-paid-for hatchery birds. No caller argument raises the cap.
- Not re-probed: actual purchase in a live session.
