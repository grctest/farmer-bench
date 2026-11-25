# Stage 2 — Acquisition and housing

Stage verdict: Fully supported by source — `buy_livestock` for `swine`, feed/mineral ordering, and housing/movement capacity gates are real; purchased pigs are not immediately saleable without arrival/housing prerequisites.

## Scope

`buy_livestock` for `swine`, `order_input` feed/minerals, `create_housing`/`move_herd`, catalog head limits, arrival movements, housing activation.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/housing.ts#housingToolEntries`, `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (movement) | source-verified |
| Provider schema / fallback / aliases | `species`/`head`/`unit` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; livestock prerequisite enabling in rejection | source-verified |
| Handler | `buyLivestock` sets adult purchase birth dates and starter feed/water reserves; housing/move handlers check capacity | source-verified |
| Engine mutation | `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` | source-verified |
| Scheduler / Night caller | arrival standstill and housing effects in the live tick | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `get_herd_status`, `get_welfare_report` | source-verified |
| Ledger / NAV / scoring | purchase cash and feed reserves; herd NAV bucket | source-verified |

## Positive path

Buying swine creates a herd with safe birth date and short reserves; `create_housing` provides confinement capacity; `move_herd` activates housing and starts an arrival standstill that gates sales.

## Negative / guard path

Housing over capacity rejects; standstill blocks an immediate sale with `daysRemaining`; unknown species/cash failures reject before mutation.

## Source citations

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
- `src/farmbench/engine/housing.ts#checkHousingCapacity`
- `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`

## Findings

No stage-specific finding.
