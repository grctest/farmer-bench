# Stage 1 - Identity, catalog and acquisition

**Entity:** `layer` ("Laying hen"). **Scenario:** seed `farmer-seed-11`, `realism_v1`, 60 hens, coop + range, 365-day horizon (chosen, not simulated). **Evidence:** source-verified unless marked.

**Stage verdict: Partially functional.** Identity, price, cap and cash debit are live; the advertised 60-head starter is not a purchase minimum (L-F03).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `buy_livestock` is one provider-visible livestock-domain entry (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, order 81.1); `layer` is an `ANIMAL_IDS` literal in its schema. |
| Reachable | PASS | Available whenever `state.livestock` may be empty (`available` is not gated on ownership for buy); cash and cap are checked before mutation. |
| Executed | PASS | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` posts one balanced ledger entry and creates/appends a herd with `createId('herd', nextSequenceNumber(...))`. |
| Effective | PASS | 350c/head from the catalog (`animals.json` layer `purchase_price_cents_per_head: 350`); head and starter feed/water reserve are persisted; the species cap is 1,500. |
| Observable / recoverable | PASS | Rejections `UNKNOWN_SPECIES`, `VALIDATION_ERROR`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (with `enablingTool: borrow_operating_line`) are non-destructive. |
| Settled / durable | PASS | Herd id is stable and survives ticks; the ledger carries the purchase. |
| Repeatable / economical | PARTIAL | A second purchase appends to the same herd; the 60-head "starter" is not enforced, so the advertised batch shape is not the actual contract. |

## Trace

| Step | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Catalog load | `loadAnimalCatalog` | startup catalog | `parseAnimalCatalog` | validates `AnimalCatalogSchema`, rejects duplicate animal/manure-facility ids | n/a | catalog in context | `get_livestock_guide` publishes `layerStarterHead` | none | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified |
| Buy | `buy_livestock {species, head, housing?, housingId?, facilityId?}` | livestock domain, phase M/A/E | `buyLivestock` | `postLedgerEntry` (livestock/inventory debit, cash credit), new `HerdState` or `head +=` | n/a | `state.livestock[]`, `finance.cashCents` from ledger | result data + herd movement `purchase` | balanced purchase entry; NAV counts herd `valueCents` | `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Cap | same | before mutation | `HERD_CAPACITY_CAPS.layer = 1500`; housing `checkHousingCapacity` | rejects `HOUSING_CAP_EXCEEDED` | n/a | unchanged | cap/current/requested in data | none | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | source-verified |
| Starter purchase | same | `HERD_MIN_CAPACITY_CAPS` | no `layer` key -> `minHead = 1` | accepts 1 head | n/a | herd of 1 | none | purchase of 350c | `registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS` | source-verified |

## Findings in this stage

- **L-F03 (Medium)** - `animals.json` advertises layer `"units": "60 starter, cap 1,500"` with `starter_head: 60`, but `HERD_MIN_CAPACITY_CAPS` has no `layer` entry, so `buy_livestock head: 1` is accepted. The guide does publish `layerStarterHead` (`src/farmbench/tools/livestock/livestock.ts#livestockGuide`), so the number is visible without being a contract. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#l-f03).

## Positive evidence

- `parseAnimalCatalog` loads `layer` with display name "Laying hen" and the 1,500 cap is enforced unconditionally before housing headroom (`buyLivestock`).
- The species cap is duplicated in `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` and used as the welfare density denominator, so overstocking is visible in two readouts and cannot be raised through an argument.
- `createLivestockSystem` is only the tick system; the herd itself is created by `buyLivestock`, as the prompt requires.

## Negative evidence / gaps

- No layer purchase minimum: the 60-head starter is advisory (L-F03).
- The prompt's claim that 60 is "not a catalog field" is contradicted by source: `starter_head: 60` exists on the layer catalog entry.
