# Stage 2 - Housing and siting: best and worst

**Verdict: partial.** Capacity is enforced at purchase and in housing, and a CFO barn bonded through `create_housing` really changes MMP compliance. But the facility id accepted by `buy_livestock` is never read, the facility capacity gate cannot bind for feedlot, and no pre-commit brief is shown.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `create_housing` order 81.3, `move_herd` 81.4 (`src/farmbench/tools/registry/housing.ts:1089-1113`). Catalog facilities are `facility_beef_confinement_barn` (600 head, `is_cfo: true`, `au_factor: 1`) and `facility_beef_open_lot` (1,000 head, `is_cfo: false`, `au_factor: 1`) (`src/farmbench/catalog/data/animals/animals.json:230-253`). `HERD_HOUSING_CAPS.feedlot = 60` (`src/farmbench/engine/livestock-constants.ts:55`). | source-verified | pass |
| Reachable | `invokeCreateHousing` binds a catalog facility, stamps `facilityId`/`isCfo`/`auFactor`, and lets the facility's design capacity own `capacityHead` (600/1000), ignoring a caller capacity (`housing.ts:291-373`). `move_herd` checks capacity (`housing.ts:423-479`). | source-verified | pass |
| Executed | The housing facility reaches `manureManagementStatus`: housing facilities are folded into AU capacity, where a CFO contributes `design_head_capacity * au_factor` and a non-CFO contributes 0 (`src/farmbench/engine/manure-management.ts:208-249, 450-466`). With `MMP_ANIMAL_UNIT_THRESHOLD = 500` (`manure-management.ts:17`), a 600-AU barn requires an MMP while the open lot does not. | source-verified | pass |
| Effective | At purchase, `buy_livestock` accepts `facilityId`, validates the species and design capacity, and stamps `herd.facilityId` (`registry-livestock-sales.ts:2037-2070, 2235`). No source file reads `herd.facilityId` (grep over `src/`: only the write at 2235 and the unrelated storage-local variable). The facility capacity gate is also unreachable for feedlot because `currentHead + head <= 60` is checked first against a 600/1,000-head facility. | source-verified | **fail** |
| Observable and recoverable | Pen condition band is published only once a herd exists: `penConditionBand` in the herd detail (`src/farmbench/engine/observe-views.ts:4234-4241`). The purchase result carries no facility headroom, stocking density, THI band or pen condition (`registry-livestock-sales.ts:2376-2400`). `get_herd_guide` is a static housing-economics bulletin, not a per-pen brief (`housing.ts:1078-1087, 243-255`). | source-verified | **fail** |
| Settled and durable | Facility attributes persist on `HousingState` and are invariant-checked (`src/farmbench/engine/state/invariants-livestock.ts` via `assertHousingInvariants`, called at 517). | source-verified | pass |
| Repeatable and economical | A CFO barn enables a 600-AU MMP (fee 600 x 15c = 9,000c/year, filable), the open lot enables none; that is a real compliance choice when the facility is created through housing. Through `buy_livestock` the choice has no effect at all. | source-verified (arithmetic) | partial |

## Trace

- **Public tool/action:** `create_housing` (`kind`, `facilityId`, optional `capacityHead`, `condition`, ...), `move_herd` (`herdId`, `housingId`), `buy_livestock` (`facilityId` read, undeclared).
- **Registration/availability:** housing entries in `housingToolEntries`; `buy_livestock` in `livestockToolEntries`.
- **Handler:** `src/farmbench/tools/registry/housing.ts#invokeCreateHousing`, `#invokeMoveHerd`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.
- **Engine mutation:** `state.housings[]`, `HousingState.facilityId/isCfo/auFactor/capacityHead`, `HerdState.housingId` and `HerdState.facilityId`.
- **Scheduler/Night caller:** MMP status is read by `apply_manure` and the compliance tooling; manure storage Night reads the same AU (`src/farmbench/engine/manure-storage.ts:528-701`).
- **Persisted state/invariants:** `HousingState` + `assertHousingInvariants`.
- **Observation/alert:** `penConditionBand` in herd detail; `manureAlerts` for storage.
- **Ledger/NAV settlement:** MMP annual fee/filing through compliance; manure facility NAV in scoring (`src/farmbench/engine/scoring.ts:789, 995`).

## Best versus worst, as implemented

- **Best:** a 60-head pen (density 1.0 of the cap) with clean bedding and a catalog facility. Note that welfare already labels density above 0.85 "overstocked" (`src/farmbench/engine/livestock-welfare.ts:98-107`), so even a legal full pen scores the lowest space band (10/25).
- **Worst:** more than 60 head is refused at purchase with `HOUSING_CAP_EXCEEDED` before any mutation; over-cap housing is refused by `move_herd` with `HOUSING_FULL`.
- **CFO choice:** only the housing-bound facility is consequential. A pen bought with `facility_beef_confinement_barn` but no housing entry behaves exactly like one with no facility (FB-F3).

## Findings

- FB-F3 (write-only facility at purchase, schema omission).
- FB-F4 (no pre-purchase brief).
