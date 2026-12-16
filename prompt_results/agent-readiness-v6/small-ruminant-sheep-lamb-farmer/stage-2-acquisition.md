# Stage 2 - Acquisition

Verdict: **Fully functional**.

Goal: buy canonical `sheep` (and a separate `guardian_dog` herd), buy feed/mineral, assign/cut pasture, lease pasture, respect housing capacity and cash.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Species ids | `ANIMAL_IDS` (`src/farmbench/catalog/schemas.ts:319`) includes `sheep` (`:324`) and `guardian_dog` (`:327`); `AnimalIdSchema` derives the literal union (`:336`) | source-verified |
| Purchase tool | `buy_livestock` in `livestockToolEntries`; `buyLivestock` (`registry-livestock-sales.ts`) applies per-species caps and a 3-day feed/water reserve | source-verified |
| Housing cap | `HERD_HOUSING_CAPS` (`src/farmbench/engine/livestock-constants.ts`) - sheep 80, guardian_dog `WORKING_DOG_CAP` 4 (`:59`); `checkHousingCapacity` (`housing.ts:668`) refuses overflow with `HOUSING_FULL` | source-verified |
| Feed/mineral | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`); input delivery gate `NEEDS_INPUT_DELIVERY` | source-verified |
| Pasture | `manage_pasture` assign/status/cut; `lease_pasture` in leases; pasture refuses fields carrying a crop (per `lat.md/finance.md#Hardened lease...`) | source-verified (doc) |
| Ids | herd ids allocated from a persisted high-water mark (`uniquePrefixedId`/`nextSequenceAfter` in `src/farmbench/core/ids.ts`) | source-verified |
| Cash | purchase debits cash through the ledger; `INSUFFICIENT_CASH` style refusals returned before state change | source-verified |

## Gate Results

- Exposed: pass - one `buy_livestock` entry, species catalog-driven.
- Reachable: pass - cash, housing headroom, pasture/fence gates.
- Executed: pass - herd created with unique id and starter reserves.
- Effective: pass - head, weight and value come from the catalog and state.
- Observable: pass - capacity/refusal reasons returned.
- Settled/durable: pass - herd persists on the core livestock array.
- Repeatable: pass - a second herd gets a fresh id.

No findings at this stage.
