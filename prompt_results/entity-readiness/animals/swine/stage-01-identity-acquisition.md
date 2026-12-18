# Stage 1 - Identity, catalog and acquisition

**Verdict: Partially functional.**

**Evidence basis:** source-verified against current `src/` and catalog JSON. No
runtime probe was executed (operator constraint: no tests, no check chain, no live
model provider).

**Persona record (recorded, not executed):** seed `farmbench-swine-audit-01`;
ruleset `realism_v1`; livestock detail `individual`; spatial 1 m with zones and
grid; opening scenario `standard` (10,000,000-cent starting capital fallback,
`MF-START-SWINE` manure facility instance, no swine herd at opening); horizon 365
days on the four-phase M/A/E/N clock.

## What the design intends

The catalog entity `swine` is one species: display name Swine, 30,000 cents/head,
0-100 head with at most 8 sows, confinement housing, a four-part ration and
pork/piglet/manure products. `swine_finish`, `swine_nursery` and `swine_sow` are
production roles of that species, and the three swine manure facilities are
distinct stage facilities with their own capacities.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `buy_livestock` (order 81.1, phase M/A/E): schema `species` union of `ANIMAL_IDS` minus bees, `head` integer >=1, `housing` confined/range, `housingId`, `lactating`, `lactationDay`, `daysBred` | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; no `available` predicate; prerequisite none | `buyLivestock` | Adds head, starter reserve, genetics rows, purchase movement | none (synchronous) | `HerdState`; `assertLivestock` bounds `sowHead` 0-8 | `get_herd_status` | debit `livestock`, debit `inventory` (starter feed), credit `cash` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Exposed | `get_livestock_guide` (order 81.15, phase `*`, read-only) | same file | `livestockGuide` | none | none | none | returns dairy cycle/ration | none | `src/farmbench/tools/livestock/livestock.ts#livestockGuide` | source-verified |
| Exposed | `get_herd_status` (foundation order 130, phase `*`): `herd_id`, `detail` herd/cohort/individual, `cursor`, `limit` 1-25 | `src/farmbench/tools/registry/foundation.ts#PLACEHOLDER_TOOLS` | dispatch at `foundation.ts` line 1062 | read-only | none | reads persisted herd | herd detail, capacity, withdrawal | none | `src/farmbench/tools/registry/foundation.ts#get_herd_status` | source-verified |
| Reachable | `parseAnimalCatalog` validates the single animals file and duplicate ids; `ANIMAL_IDS` includes `swine` | `src/farmbench/catalog/animals.ts#parseAnimalCatalog`, `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` | catalog load | none | none | catalog frozen | n/a | n/a | same | source-verified |
| Reachable | 100-head buy cap: `HERD_CAPACITY_CAPS.swine = 100`, checked before cash or state mutation; 8-sow band `MAX_SOW_HEAD = 8` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS`, `src/farmbench/engine/livestock-constants.ts#MAX_SOW_HEAD` | `buyLivestock` | rejects `HOUSING_CAP_EXCEEDED` | none | no mutation on rejection | rejection data carries cap/current/requested | none | same | source-verified |
| Executed | `canonicalSpeciesId` -> `normalizeLivestockSpeciesId` collapses aliases to `swine` | `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` | `buyLivestock` | herd `speciesId: 'swine'` | none | herd row | n/a | n/a | same | source-verified |
| Executed | optional facility binding `facilityId` against `animals.manure_facilities` with matching `species_id`, then design-capacity check | handler reads it; not declared in the schema | `buyLivestock` | stamps `facilityId` on the new herd | none | `HerdState.facilityId` | none | none | `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Effective | purchase price is catalog `purchase_price_cents_per_head` 30,000 | `animals.json` swine row | `buyLivestock` | `costCents = 30000 * head` | none | `valueCents` | n/a | ledger | same | source-verified |
| Effective | role resolution: `livestockRoleForHerd` derives sow/nursery/finisher from persisted state | `src/farmbench/engine/calibrated-livestock.ts#livestockRoleForHerd` | no caller | none | none | `sowHead` persisted, never read | none | none | same | source-verified |
| Observable | `sowHead` stamped `min(8, head)` on every swine purchase, including finishers | `buyLivestock` | `buyLivestock` | herd `sowHead` | none | invariant 0..8 passes | not projected | none | same | source-verified |
| Settled | purchase movement `kind:'purchase'` via `appendHerdMovement` | `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` | `buyLivestock` | movement record | none | `HERD_MOVEMENT_CAP` 256 | `get_livestock_movements` | n/a | same | source-verified |
| Repeatable | second purchase on the same species joins the existing herd (`existingIndex >= 0`) and re-stocks reserves | `buyLivestock` | `buyLivestock` | head/value add | none | one herd per species | n/a | ledger | same | source-verified |

## Trace

1. `loadCatalogBundle` -> `loadAnimalCatalog` -> `parseAnimalCatalog` validates
   `animals.json` with `AnimalCatalogSchema`; `swine` is a closed `AnimalId` and the
   three swine facilities reference it.
2. Agent calls `buy_livestock {species:'swine', head:100}`.
   `canonicalSpeciesId` normalises to `swine`; the catalog row is found
   (`buyLivestock` line 1822).
3. `HERD_CAPACITY_CAPS.swine` 100 is checked against the sum of swine head before
   any cash or state change (line 1870-1897). A second 1-head purchase is refused
   `HOUSING_CAP_EXCEEDED`.
4. `breedingSpeciesForHerd('swine')` returns `sow`, so `sowHeadForPurchase` is
   `min(8, 100) = 8` (line 1945).
5. `ageDays` resolves from `purchase_age_days: 180` because it is <= the cattle
   maturity fallback 450 (line 1972).
6. Cost is 100 x 30,000 = 3,000,000 cents plus starter feed
   (100 x 2.5 kg x 3 days x 30 cents = 22,500) and starter water (2,400 L).
7. `postLedgerEntry` debits livestock and inventory, credits cash; the herd row is
   created with `sowHead: 8`, `premisesId: PREM-<herd>`, a purchase movement and
   100 genetics replacement records.
8. `get_herd_status` reads the persisted row. `get_livestock_guide` ignores swine
   and returns the dairy guide.

## Findings

- **SW-02** (Medium): stage roles are not live; `sowHead` is written but never
  consumed.
- **SW-06** (High): `purchase_age_days: 180` on a 120-day curve puts a bought pig
  at market weight.
- **SW-07** (High, economic): 30,000-cent purchase exceeds every terminal outlet
  value.
- **SW-09** (Low): the `facilityId` argument is read by the handler but absent from
  the provider schema.
- **SW-13** (Low): the three swine facilities are manure-facility rows without
  cost or housing kind; only the small finisher is referenced at opening.

## Stage verdict rationale

Identity, price, 100-head cap, sow bound and purchase settlement are real and
source-verified. The facility-stage identity and production roles are not: one
`swine` herd is always a finisher for live readers, and the guide does not cover
swine. That is a partial capability, not a complete loop.
