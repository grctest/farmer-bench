# Stage 1 - Identity, catalog and acquisition

**Entity:** `broiler` ("Broiler"). **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, brooder pen, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** `broiler` is a distinct catalog animal, the 300 minimum and 2,500 cap are enforced on the buy path, 400c/head debits cash, and no caller can mint birds.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `buy_livestock` single livestock-domain entry; `broiler` is an `ANIMAL_IDS` literal. |
| Reachable | PASS | No ownership prerequisite for a first purchase; cash, batch minimum and species cap checked before mutation. |
| Executed | PASS | `buyLivestock` creates a herd with a stable id and posts a balanced entry. |
| Effective | PASS | 400c/head from catalog; `HERD_MIN_CAPACITY_CAPS.broiler = 300`; `HERD_CAPACITY_CAPS.broiler = 2500`. |
| Observable | PASS | `BATCH_BELOW_MINIMUM` carries `min`; `HOUSING_CAP_EXCEEDED` carries cap/current/requested; `UNKNOWN_SPECIES` for typos. |
| Settled / durable | PASS | Herd id, head and book value persist. |
| Repeatable | PASS | A second batch appends to the same herd (with the multi-batch caveat B-F02). |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Catalog | `loadAnimalCatalog` | startup | `parseAnimalCatalog` | validates schema and unique ids | n/a | catalog | guide | none | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified |
| Buy | `buy_livestock {species: broiler, head}` | livestock domain | `buyLivestock` | ledger + herd create/append | n/a | `state.livestock[]` | result | cash credit / livestock debit | `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Min | same | before mutation | `HERD_MIN_CAPACITY_CAPS` | `head < 300` -> `BATCH_BELOW_MINIMUM` | n/a | unchanged | min in data | none | `registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS` | source-verified |
| Cap | same | before mutation | `HERD_CAPACITY_CAPS` + housing capacity | `current + head > 2500` -> `HOUSING_CAP_EXCEEDED` | n/a | unchanged | cap in data | none | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | source-verified |

## Findings in this stage

None.

## Positive evidence

- `broiler` and `layer` are separate catalog rows with different products, prices and housing; `canonicalSpeciesId` maps the loose alias `chicken` to `broiler` (not to layer), so the identity is distinct rather than collapsed.
- The purchase age for broilers is deliberately 0 (`curveMaturityDays = 0`), so the 63-day grow-out is reachable by elapsed time.
- Starter feed and water reserves are charged at purchase; an unfunded purchase is rejected with `enablingTool: borrow_operating_line`.

## Negative evidence / gaps

- The catalog `daily_product_units_per_head` for broiler is 0, so no daily product accrues; all value must come from a sale. This is correct for a meat batch but means an agent that forgets to sell has no income.
