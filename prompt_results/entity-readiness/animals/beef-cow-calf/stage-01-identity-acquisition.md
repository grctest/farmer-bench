# Stage 1 - Identity, catalog and acquisition

**Entity:** `beef_cow_calf` ("Beef cow-calf"). **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, pasture + hay barn, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Identity, cap, price, cash debit and herd creation are live, but a purchase that supplies `daysBred` is silently treated as open (C-F02).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `buy_livestock` livestock-domain entry; `beef_cow_calf` is an `ANIMAL_IDS` literal. |
| Reachable | PASS | First purchase needs no prior herd; cash, min 6 and cap 40 are checked before mutation. |
| Executed | PASS | `buyLivestock` posts a balanced ledger entry and creates a herd with a stable id. |
| Effective | PARTIAL | 150,000c/head and 6-40 enforced; `daysBred` does not seed pregnancy. |
| Observable | PASS | `BATCH_BELOW_MINIMUM` (min 6), `HOUSING_CAP_EXCEEDED` (cap 40), `INSUFFICIENT_FUNDS`.
| Settled / durable | PASS | Herd id and book value persist.
| Repeatable | PASS | A second purchase appends head to the same herd.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Catalog | `loadAnimalCatalog` | startup | `parseAnimalCatalog` | validates | n/a | catalog | guide | none | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified |
| Buy | `buy_livestock {species, head, housing?, facilityId?}` | livestock domain | `buyLivestock` | ledger + herd create/append | n/a | `state.livestock[]` | result | cash credit / livestock debit | `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Min | same | before mutation | `HERD_MIN_CAPACITY_CAPS.beef_cow_calf = 6` | rejects < 6 | n/a | unchanged | min data | none | `registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS` | source-verified |
| Cap | same | before mutation | `HERD_CAPACITY_CAPS.beef_cow_calf = 40` + housing | rejects over 40 | n/a | unchanged | cap data | none | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | source-verified |
| Bred intake | same with `daysBred` | same | `buyLivestock` | schedules a forecast-only parturition row; **does not set `breeding`** | gestation Night would need `breeding.status === 'bred'` | `herd.breeding` absent | parturition forecast | none | `registry-livestock-sales.ts#buyLivestock` (`const bred = false`) | source-verified |

## Findings in this stage

- **C-F02 (High, also stage 6)** - `const bred = false; const breedingDays = 0;` are hard-coded, so the `breeding` patch is never written, even when `daysBred` is supplied and a forecast-only parturition row is scheduled. `daysBred` is not listed in `ignoredPurchaseArgs`. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#c-f02).

## Positive evidence

- `beef_cow_calf` is a distinct catalog row from `feedlot` and `dairy_cow`; `canonicalSpeciesId` maps `cow`/`beef`/`beef_cow` to it and leaves `feedlot` separate.
- The species cap is enforced unconditionally before housing headroom, and the same cap is the welfare density denominator.
- `createLivestockSystem` is only the tick system; the herd is created by `buyLivestock`.

## Negative evidence / gaps

- A bought cow has no persisted age unless the catalog supplies `purchase_age_days` (it does not), so `daysSinceBirth` is absent and the 450-day breeding gate assumes maturity (`?? readinessWindow.minAgeDays`). Buying an immature heifer is not distinguishable from a mature cow.
- `daysBred` is silently ineffective (C-F02).
