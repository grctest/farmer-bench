# Stage 1 — Identity, catalog and acquisition

Scenario reasoned about (not run): seed `beef-cow-calf-audit-7`, ruleset
`realism_v1` (detail `individual`), canonical `standard` opening, difficulty
`standard`, observability `full`, horizon 365 days / 1,460 ticks.

**Verdict: fully functional in source** (no runtime probe; acquisition path is
complete, capped and funded). No stage-1 finding.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Catalog id `beef_cow_calf`, name `Beef cow-calf`, units `6-40`, 150000¢/head, 12 kg feed, 50 L water, 25 kg manure, products beef-calf/cull-cow/manure | `src/farmbench/catalog/data/animals/animals.json` row `beef_cow_calf` | committed-artifact |
| Loader validates the catalog and rejects duplicate ids / dangling facility species | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified |
| `beef_cow_calf` is a distinct species id, not an alias of feedlot/dairy | `SPECIES_RATIONS`, `SPECIES_GROWTH_CURVES`, `CULL_PRODUCT_BY_SPECIES`, `HERD_CAPACITY_CAPS` each key it separately | source-verified |
| Buy-side cap 40 head, minimum 6 head | `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` (`beef_cow_calf: 40`), `HERD_MIN_CAPACITY_CAPS` (`beef_cow_calf: 6`) | source-verified |
| Purchase debits cash and credits livestock/inventory; posts purchase movement | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (ledger + `appendHerdMovement`) | source-verified |
| Out-of-range purchase rejected before mutation | same: `BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED` (species cap), housing `checkHousingCapacity`, `INSUFFICIENT_FUNDS` | source-verified |
| `createLivestockSystem` is only the tick system; acquisition is a tool handler | `src/farmbench/engine/livestock.ts#createLivestockSystem` vs `buyLivestock` | source-verified |
| `buy_livestock` is provider-visible in the livestock domain without a herd | `src/farmbench/tools/livestock/livestock.ts` entry order 81.1 (no `available`, no `prerequisite`); not in `LIVESTOCK_ONLY_TOOLS` (`src/farmbench/tools/registry.ts`) | source-visible |
| Stable herd ids and high-water mark | `allocateHerdId` in `buyLivestock`; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` checks `herdIdHighWater` | source-verified |

## Complete trace

- **Tool/schema:** `buy_livestock` (order 81.1, domain `livestock`, action `buy`,
  phase `M/A/E`), closed `inputSchema` with `species` enum from `ANIMAL_IDS`
  (excluding bees), `head` integer ≥ 1, housing/housingId/lactating/lactationDay/daysBred.
- **Registration/availability predicate:** none (`available` absent,
  `prerequisite` absent), so an empty farm can buy the first herd.
- **Handler:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.
- **Engine mutation:** appends or grows the `HerdState` (`head`, `valueCents`,
  starter feed/water reserves, optional `breeding` when a brand-new herd is
  bought bred), posts a purchase movement, optionally seeds the genetics ledger
  with catalog reference EPDs, and schedules a forecast-only `parturition` row.
- **Scheduler/Night caller:** the purchase itself is synchronous; the herd then
  enters the Night tick via `src/farmbench/engine/livestock.ts#createLivestockSystem`
  → `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- **Persisted state/invariants:** `FarmState.livestock`, `genetics`,
  `extendedSystems.herdIdHighWater`, ledger postings; `assertLivestock` bounds
  reserves/health and the id high-water mark.
- **Observation:** herd rows appear in `Observation.herds`
  (`src/farmbench/engine/observe.ts#buildObservation`); `get_herd_status` reads care
  ages, capacity and detail.
- **Ledger/NAV settlement:** balanced `livestock`/`inventory` debit against cash;
  terminal herd value is priced by
  `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` inside
  `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.

## Notes

- The 150000¢/head price is catalog data (`purchase_price_cents_per_head`), so a
  caller cannot set it; `buyLivestock` reads it from the catalog.
- `6-40` is enforced twice: the minimum on the buy path and the maximum both on
  the buy path and as the housing/tick density denominator
  (`HERD_HOUSING_CAPS`, same value 40, duplicated deliberately across the
  engine/tool boundary).
