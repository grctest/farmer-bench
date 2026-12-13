# Stage 3 - Replacement sourcing

Do `buy_livestock` and reared replacements use honest age/weight/performance baselines, housing/species caps, cash, genetics records and productive head?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Handler | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `buy_livestock` | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` -> `registry-livestock.ts#buyLivestock` -> `registry-livestock-sales.ts#buyLivestock` | - | - | - | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Species cap | - | `HERD_CAPACITY_CAPS[speciesId]` and min flock size | - | - | - | same (`HERD_CAPACITY_CAPS`, `HERD_MIN_CAPACITY_CAPS`) | source-verified |
| Housing cap | - | `checkHousingCapacity(structure, assigned, head)` or facility `design_head_capacity` | `housings`, `facilityId` | - | `src/farmbench/engine/housing.ts#checkHousingCapacity` | source-verified |
| Age baseline | - | catalog `purchase_age_days` / `adult` / growth curve / wean-age floor; caller `ageDays`, `daysSinceBirth`, `adult` echoed as ignored | `daysSinceBirth` | - | same | source-verified |
| Weight baseline | - | catalog/curve-derived; caller weight keys are not the authority | `avgWeightKg` | - | same | source-verified |
| Lactation baseline | - | facade strips caller `lactating`/`lactationDay` when no dairy herd exists; otherwise `dairyReplacementValuation` prices persisted state and charges a balanced premium | `lactationDay`, herd `valueCents` | livestock debit / cash credit | `src/farmbench/engine/dairy-operations.ts#dairyReplacementValuation`, `registry-livestock.ts#buyLivestock` | source-verified |
| Cash | - | `INSUFFICIENT_FUNDS` with required breakdown before any mutation | - | - | same | source-verified |
| Genetics | - | catalog reference EPDs; unique record ids `${herdId}-P${year}-${day}-<seq>-<head>` | genetics ledger | - | same | source-verified |
| Productive head | - | head added to the existing species herd or a new herd with unique id | `head`, `valueCents` | livestock debit | same | source-verified |

## Findings

- **F1 (Low): the lactation premium is priced from the first dairy herd, not the herd being joined or replaced.** `registry-livestock.ts#buyLivestock` uses `state.livestock.find(herd => herd.speciesId === 'dairy_cow')` as `targetHerd`, and `dairyReplacementValuation` is a herd-level aggregate read. With several dairy herds the premium may not describe the receiving herd. Fix: resolve the target herd from `replacesHerdId`/`housingId` first.
- Prior **DC-01 is not reproducible** at this facade: caller lactation claims are echoed and the premium is persisted-state-derived. Prior **DC-02** is resolved (replacement target has live read callers).
