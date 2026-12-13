# Stage 1 - Identity, catalog and acquisition

**Entity:** `feedlot` ("Feedlot"), calibrated alias `beef_feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, pen + confinement barn, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The `feedlot` catalog entry, 60-head cap, 120,000c/head debit and herd creation are live; the advertised `beef_feedlot` alias is unreachable (FF-F01).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PARTIAL | `buy_livestock` is provider-visible, but its species schema is a union of `ANIMAL_IDS` literals, which contains `feedlot` and not `beef_feedlot`. |
| Reachable | PARTIAL | `feedlot` reachable; `beef_feedlot` fails schema validation, and if it reached the handler `canonicalSpeciesId` would return it unchanged (no alias entry) and the catalog lookup would return `UNKNOWN_SPECIES`. |
| Executed | PASS | `buyLivestock` posts a balanced entry and creates a herd with a stable id. |
| Effective | PASS | 120,000c/head; `HERD_CAPACITY_CAPS.feedlot = 60`; housing/facility headroom checked. |
| Observable | PASS | `HOUSING_CAP_EXCEEDED` carries cap/current/requested; `UNKNOWN_SPECIES` for an unresolved id. |
| Settled / durable | PASS | Herd id, 380 kg start weight, 180-day start age persist. |
| Repeatable | PASS | Second placement appends to the same herd. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Catalog | `parseAnimalCatalog` | startup | `parseAnimalCatalog` | validates `feedlot` | n/a | catalog | guide | none | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified |
| Alias resolve | `buy_livestock {species:'beef_feedlot'}` | schema first | `canonicalSpeciesId` -> `normalizeLivestockSpeciesId` | **no `beef_feedlot` alias**; returns `beef_feedlot`; catalog lookup undefined -> `UNKNOWN_SPECIES` | n/a | unchanged | error data | none | `registry-livestock-sales.ts#canonicalSpeciesId`; `calibrated-livestock.ts#SPECIES_ID_ALIASES` | source-verified |
| Buy | `buy_livestock {species:'feedlot', head}` | livestock domain | `buyLivestock` | ledger + herd | n/a | `state.livestock[]` | result | cash credit / livestock debit | `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Cap | same | before mutation | `HERD_CAPACITY_CAPS.feedlot = 60` | reject over 60 | n/a | unchanged | cap data | none | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | source-verified |
| Placement state | same | same | `buyLivestock` | `avgWeightKg = 380`, `daysSinceBirth = 180` | n/a | herd fields | result | none | `registry-livestock-sales.ts#buyLivestock`; `livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG` | source-verified |

## Findings in this stage

- **FF-F01 (High)** - the tool description advertises "feedlot or alias beef_feedlot", but `ANIMAL_IDS` has no `beef_feedlot` literal, and `SPECIES_ID_ALIASES` has `feeder`, `feeder_cattle`, `feedlot_cattle` but not `beef_feedlot`. The alias is documented and dead. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#ff-f01).

## Positive evidence

- `feedlot` is a distinct catalog row; `beef_feedlot` is the calibrated-baseline id mapped from `feedlot` (`ENGINE_SPECIES_TO_CALIBRATED`), which is why the alias exists in prose - but the reverse mapping is missing.
- The species cap is checked before housing headroom and cannot be raised by an argument.
- Placement persists the 380 kg purchase weight and 180-day age, so the pen does not start at the curve's day-0 birth weight.

## Negative evidence / gaps

- The alias is dead at both layers (FF-F01).
- The catalog advertises `0-60` head, but `buy_livestock` requires `head >= 1`, so the effective range is 1-60 and an empty pen cannot be "placed" (a low drift, not a separate finding).
