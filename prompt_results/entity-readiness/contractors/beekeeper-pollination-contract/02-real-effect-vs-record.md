# 02 — What it actually does versus what it only records

## Scope

Does accepting a contract rent living colonies onto the field through apiary seams and change pollination outcome, or merely record a contract?

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Colony binding at accept | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`accept_contract` selects unreserved live colonies, `slice(0, hiveCount)`) | source-verified |
| Seam written | same handler builds `apiarySeams` entries `{ colonyId, fieldId: bindingFieldId }` (patches existing seam's `fieldId`, else pushes) | source-verified |
| Active-window colony set | `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` (`status === 'accepted' && yearIndex && startDay <= day <= endDay`) | source-verified |
| Rented credit per field | `src/farmbench/engine/bees.ts#rentedHivesForField` (contract colony + seam field + living) | source-verified |
| Farm-wide pool excludes rented | `src/farmbench/engine/bees.ts#effectiveHives(apiary, excludedColonyIds)`; callers pass `activePollinationContractColonyIds` (`src/farmbench/engine/agronomy.ts` ~1323, `src/farmbench/engine/apiary-harvest-capacity.ts`, `observe-views.ts`) | source-verified |
| Yield effect | `src/farmbench/engine/agronomy.ts` ~1427–1440 (`canonicalPollinationFactor` on flowering stand with `onFarmHiveCount + rentedHivesForField`); `src/farmbench/engine/crop-completion-harvest.ts` ~237–285 harvest factor | source-verified |
| Harvest exclusion | `src/farmbench/tools/livestock/registry-apiary-harvest.ts` excludes `rentedColonyIds` from honey harvest | source-verified |
| Contract record | `ApiaryPollinationContract` in `src/farmbench/engine/bees.ts` (colonyIds, seam-derived overlap; `state.apiaryContracts`) | source-verified |

## Trace

`offers` → `POLL-<year>-<field>-<start>-<end>`; `accept_contract` pushes `{...contract, status:'accepted'}` into `state.apiaryContracts` and (if needed) writes `state.apiarySeams`. On every tick the apiary system recomputes `activePollinationContractColonyIds(state.apiaryContracts, year, day)`; `agronomy` computes `onFarmHiveCount = effectiveHives(state.apiary, rentedColonyIds)` and `effectiveHiveCount = onFarmHiveCount + rentedHivesForField(state, field.id, year, day)`, then applies `canonicalPollinationFactor` only while the stand is `flowering`. Harvest settlement (`crop-completion-harvest.ts`) repeats the same sum. Therefore a contract has a real, persisted effect on the contracted field's yield and removes those colonies from the farm-wide pool — it is not a record-only write.

## Verdict

**Functional** for the mechanics tested (farm-owned colonies seamed onto a farm field). Note the contract is an internal re-assignment of the farm's own colonies, not a rental of the neighbour's.

## Findings

- **F-07 (Medium)** — `rentedHivesForField` omits the `population / HIVE_POPULATION_REFERENCE` share that `effectiveHives` applies, so a nearly empty contracted colony earns a full hive credit on the field (potential yield over-credit).
